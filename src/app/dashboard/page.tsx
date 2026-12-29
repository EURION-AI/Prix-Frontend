'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { UsageMeter } from '@/components/dashboard/UsageMeter';
import { EntitlementsCard } from '@/components/dashboard/EntitlementsCard';
import { PrixConfigEditor } from '@/components/dashboard/PrixConfigEditor';
import { VerificationJobs } from '@/components/dashboard/VerificationJobs';
import { RepoIntelligence } from '@/components/dashboard/RepoIntelligence';
import { ConnectedApps } from '@/components/dashboard/ConnectedApps';
import { AutonomousRuns } from '@/components/dashboard/AutonomousRuns';
import { TeamOrganizations } from '@/components/dashboard/TeamOrganizations';
import { CommandChip } from '@/components/dashboard/CommandChip';
import { useAuth, type AuthUser } from '@/components/providers/AuthProvider';
import { FREE_MAX_REPOS, PLAN_META } from '@/lib/pricing';
import styles from './dashboard.module.css';

type DashboardTab = 'repos' | 'verify' | 'intel' | 'connected' | 'autonomous' | 'team';
const DASHBOARD_TABS: Array<{ key: DashboardTab; label: string }> = [
  { key: 'repos', label: 'Repositories' },
  { key: 'verify', label: 'Verification' },
  { key: 'intel', label: 'Intelligence' },
  { key: 'connected', label: 'Connected Apps' },
  { key: 'autonomous', label: 'Autonomous' },
  { key: 'team', label: 'Team' },
];
function parseDashboardTab(raw: string | null): DashboardTab {
  return DASHBOARD_TABS.some((t) => t.key === raw) ? (raw as DashboardTab) : 'repos';
}

interface RepoItem {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  updated_at: string;
  html_url?: string;
  appInstalled?: boolean;
}

function DashboardDialog({ titleId, onClose, children }: { titleId: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={styles.dialogContent}>{children}</div>
    </dialog>
  );
}

function DashboardInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { refresh: refreshAuth, logout: signOut } = useAuth();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [repos, setRepos] = useState<RepoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyRepo, setBusyRepo] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const [search, setSearch] = useState('');
  const [filterSelected, setFilterSelected] = useState(false);
  const [sortBy, setSortBy] = useState<'date' | 'name-asc' | 'name-desc'>('date');
  const [installUrl, setInstallUrl] = useState<string>(
    `https://github.com/apps/${process.env.NEXT_PUBLIC_GITHUB_APP_NAME || 'prix-ai-automation'}/installations/new`
  );
  const [installModalRepo, setInstallModalRepo] = useState<RepoItem | null>(null);
  const [restrictionModal, setRestrictionModal] = useState<{
    kind: 'private_repo' | 'repo_limit';
    repoName: string;
    message: string;
  } | null>(null);
  const [recheckingModal, setRecheckingModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [dismissedSetupModal, setDismissedSetupModal] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(false);
  const inviteParam = params.get('invite') || '';
  const activeTab = parseDashboardTab(params.get('tab') ?? (inviteParam ? 'team' : null));

  const selectTab = (next: DashboardTab) => {
    const url = new URL(window.location.href);
    if (next === 'repos' && !url.searchParams.has('invite')) url.searchParams.delete('tab');
    else url.searchParams.set('tab', next);
    window.history.replaceState(null, '', url);
  };

  const navigateTabs = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = DASHBOARD_TABS.length;
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = (index + count - 1) % count; break;
      case 'ArrowRight': next = (index + 1) % count; break;
      case 'Home': next = 0; break;
      case 'End': next = count - 1; break;
      default: return;
    }
    event.preventDefault();
    const tab = DASHBOARD_TABS[next].key;
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`#dashboard-tab-${tab}`)?.focus();
    selectTab(tab);
  };

  const requestEpoch=useRef(0);
  const getLoginUrl = useCallback(() => {
    const sp = new URLSearchParams(params.toString());
    sp.delete('refresh');
    const qs = sp.toString();
    const target = qs ? `/dashboard?${qs}` : '/dashboard';
    return `/login?next=${encodeURIComponent(target)}`;
  }, [params]);

  const loadUserAndRepos = useCallback(async (force = false): Promise<RepoItem[]> => {
    const epoch=++requestEpoch.current;
    const profile = await refreshAuth(force);
    if(epoch!==requestEpoch.current)return [];
    if (!profile) {
      router.replace(getLoginUrl());
      return [];
    }

    const repoRes = await fetch('/api/github/repos', { method:'POST', credentials: 'include' });
    if(epoch!==requestEpoch.current)return [];
    if (repoRes.ok) {
      const repoData = await repoRes.json();
      if(epoch!==requestEpoch.current)return [];
      const loadedRepos: RepoItem[] = Array.isArray(repoData?.repos) ? repoData.repos : [];
      setRepos(loadedRepos);
      if (repoData?.installUrl) {
        setInstallUrl(repoData.installUrl);
      }
      setUser({
        ...profile,
        githubInstallationId:
          repoData?.installationId !== undefined ? repoData.installationId : profile.githubInstallationId,
        installationStatus:
          typeof repoData?.installationStatus === 'string'
            ? repoData.installationStatus
            : profile.installationStatus,
        selectedRepos: Array.isArray(repoData?.selectedRepos)
          ? repoData.selectedRepos
          : profile.selectedRepos,
      });
      return loadedRepos;
    }

    setUser(profile);
    if (repoRes.status === 401) {await signOut(); router.replace(getLoginUrl());}
    else setMessage({kind:'warn', text:'GitHub unavailable. Please retry.'});
    return [];
  }, [refreshAuth, router, signOut, getLoginUrl]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        if (active) await loadUserAndRepos(params.get('refresh')==='true');
      } catch {
        if (active) setMessage({ kind: 'warn', text: 'Failed to load dashboard data.' });
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
      requestEpoch.current++;
    };
  }, [loadUserAndRepos, params]);

  const lastFocusCheckRef = useRef(0);

  // Auto-recheck GitHub App installation when the user switches back from GitHub settings
  useEffect(() => {
    const onFocus = () => {
      const now = Date.now();
      if (document.visibilityState === 'visible' && !loading && now - lastFocusCheckRef.current > 5000) {
        lastFocusCheckRef.current = now;
      void loadUserAndRepos(true).catch(() => setMessage({kind:'warn',text:'Refresh failed. Please retry.'}));
      }
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadUserAndRepos, loading]);

  const checkInstallation = async () => {
    setMessage(null);
    setCheckingSetup(true);
    try {
      const res = await fetch('/api/github/discover-installation', { method:'POST', credentials: 'include' }).catch(()=>null);
      const data = await res?.json().catch(()=>null);
      if (!res?.ok || !data) return setMessage({kind:'warn',text:'Unable to check GitHub. Please retry.'});
      if (data?.found) {
        setDismissedSetupModal(true);
        setMessage({ kind: 'ok', text: 'GitHub App connected! Now click Enable PRIX on any repository below.' });
        await loadUserAndRepos(true).catch(()=>setMessage({kind:'warn',text:'Unable to refresh repositories.'}));
      } else {
        setMessage({ kind: 'warn', text: 'GitHub App installation not found yet. Install it first and retry.' });
      }
    } finally {
      setCheckingSetup(false);
    }
  };

  const toggleRepo = async (repo: RepoItem) => {
    if (!user || busyRepo) return;
    const isSelected = user.selectedRepos.includes(repo.full_name);
    const action = isSelected ? 'remove' : 'add';

    if (action === 'add' && repo.appInstalled === false) {
      setModalError(null);
      setInstallModalRepo(repo);
      return;
    }

    setBusyRepo(repo.full_name);
    setMessage(null);

    try {
      const res = await fetch('/api/github/select-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ repo: repo.full_name, action, repositoryId: repo.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.code === 'app_not_installed') {
          if (data?.installUrl) setInstallUrl(data.installUrl);
          setModalError(null);
          setInstallModalRepo(repo);
          return;
        }
        if (data?.code === 'private_repo_restricted') {
          setRestrictionModal({
            kind: 'private_repo',
            repoName: repo.full_name,
            message:
              data?.error ||
              'Private repositories require Pro or higher. Upgrade to unlock PRIX on private repos.',
          });
          return;
        }
        if (data?.code === 'repo_limit_reached') {
          setRestrictionModal({
            kind: 'repo_limit',
            repoName: repo.full_name,
            message:
              data?.error ||
              `Free plan supports up to ${FREE_MAX_REPOS} active repositories. Disable one or upgrade for unlimited repositories.`,
          });
          return;
        }
        setMessage({ kind: 'warn', text: data?.error || 'Could not update repository.' });
        return;
      }
      requestEpoch.current++;
      setUser(current=>current?.githubId===user.githubId?{ ...current, selectedRepos: data.selectedRepos || [] }:current);
      void refreshAuth(true).catch(()=>setMessage({kind:'warn',text:'Selection saved. Refresh to sync your profile.'}));
    } catch {
      setMessage({ kind: 'warn', text: 'Network error while updating repository.' });
    } finally {
      setBusyRepo(null);
    }
  };

  const recheckRepoAccess = async () => {
    if (!installModalRepo) return;
    setRecheckingModal(true);
    setModalError(null);
    try {
      const loaded = await loadUserAndRepos(true);
      const updated = loaded.find((r) => r.full_name === installModalRepo.full_name);
      if (updated?.appInstalled) {
        const repoName = updated.full_name;
        setInstallModalRepo(null);
        setMessage({ kind: 'ok', text: `GitHub App access confirmed for ${repoName}. You can enable PRIX now.` });
      } else {
        setModalError(
          `Still waiting for GitHub App access on ${installModalRepo.full_name}. Save your changes on GitHub and click Recheck.`
        );
      }
    } catch {setModalError('Retry the GitHub check.');} finally {
      setRecheckingModal(false);
    }
  };

  const logout = async () => {
    try { requestEpoch.current++; await signOut(); setRepos([]); setUser(null); }
    catch { return setMessage({kind:'warn',text:'Sign out failed. Retry.'}); }
    router.replace('/');
  };

  const filteredRepos = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = repos.filter((r) => {
      if (q && !r.full_name.toLowerCase().includes(q)) return false;
      if (filterSelected && !(user?.selectedRepos || []).includes(r.full_name)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name-asc') return a.full_name.localeCompare(b.full_name);
      if (sortBy === 'name-desc') return b.full_name.localeCompare(a.full_name);
      const aInst = a.appInstalled ? 1 : 0;
      const bInst = b.appInstalled ? 1 : 0;
      if (aInst !== bInst) return bInst - aInst;
      return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
    });
  }, [repos, search, filterSelected, sortBy, user?.selectedRepos]);

  if (loading || !user) {
    return (
      <div className="wrap" aria-busy={!message}>
        {message ? (
          <div className="app-card">
            <div className="app-banner app-banner-warn" style={{ marginBottom: 14 }}>
              <span>{message.text}</span>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="button dark small"
                onClick={() => {
                  setMessage(null);
                  setLoading(true);
                  loadUserAndRepos(true)
                    .catch(() => setMessage({ kind: 'warn', text: 'Failed to load dashboard data.' }))
                    .finally(() => setLoading(false));
                }}
              >
                Retry
              </button>
              <Link className="button outline small" href={getLoginUrl()}>
                Sign in with GitHub
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 28 }}>
              <span className="app-skeleton" style={{ width: 160, height: 14, marginBottom: 12 }} />
              <span className="app-skeleton" style={{ width: 260, height: 42, marginBottom: 10 }} />
              <span className="app-skeleton" style={{ width: 340, height: 16 }} />
            </div>
            <div className="app-grid app-grid-3" style={{ marginBottom: 24 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="app-card">
                  <span className="app-skeleton" style={{ width: 100, height: 12, marginBottom: 12 }} />
                  <span className="app-skeleton" style={{ width: 120, height: 32, marginBottom: 8 }} />
                  <span className="app-skeleton" style={{ width: 160, height: 12 }} />
                </div>
              ))}
            </div>
            <div className="app-card">
              <span className="app-skeleton" style={{ width: '100%', height: 42, marginBottom: 12 }} />
              <span className="app-skeleton" style={{ width: '100%', height: 58, marginBottom: 8 }} />
              <span className="app-skeleton" style={{ width: '100%', height: 58 }} />
            </div>
          </>
        )}
      </div>
    );
  }

  const meta = PLAN_META[user.plan] || PLAN_META.free;
  const repoLimitLabel = user.plan === 'free' ? `${Math.min(user.selectedRepos.length,FREE_MAX_REPOS)} / ${FREE_MAX_REPOS}` : `${user.selectedRepos.length} / ∞`;
  const hasInstall = Boolean(user.githubInstallationId && user.installationStatus === 'connected');
  const activeInstalledRepos = repos.filter((r) => user.selectedRepos.includes(r.full_name) && r.appInstalled !== false);
  const hasRepos = activeInstalledRepos.length > 0;
  const hasReviewed = user.prsReviewed > 0;
  const setupStep = !hasInstall ? 1 : !hasRepos ? 2 : !hasReviewed ? 3 : 4;
  const showOnboarding = setupStep <= 3 || params.get('pending_install') === 'true';
  const showSetupModal = !hasInstall && !dismissedSetupModal && !installModalRepo;
  const unavailableRepos = user.selectedRepos.filter(name => !repos.some(repo => repo.full_name === name));
  const hasFilters = Boolean(search.trim() || filterSelected);

  return (
    <div className={`wrap ${styles.workspace}`}>
      <header className={styles.header}>
        <div>
          <p className={styles.account}>
            <svg className="icon brand" aria-hidden="true"><use href="#github" /></svg>
            @{user.username}
          </p>
          <h1 className={styles.title}>
            Your <em>dashboard</em>
          </h1>
        </div>

        <div className={styles.accountActions}>
          <nav className={`app-subnav ${styles.accountNav}`} aria-label="Dashboard sections">
            <Link href="/dashboard" aria-current="page">Workspace</Link>
            <Link href="/dashboard/plan">Plan Guide</Link>
            <Link href="/dashboard/profile">Profile</Link>
            <Link href="/dashboard/settings/billing">Billing</Link>
            <Link href="/affiliate">Affiliate</Link>
          </nav>
          <button type="button" className={styles.textAction} onClick={logout}>Sign out</button>
        </div>
      </header>

      {message && !showSetupModal && (
        <div className={`app-banner ${message.kind === 'warn' ? 'app-banner-warn' : 'app-banner-ok'}`}>
          <span role={message.kind === 'warn' ? 'alert' : 'status'}>{message.text}</span>
          <button type="button" className="button outline small" onClick={() => setMessage(null)}>
            Dismiss
          </button>
        </div>
      )}

      {showOnboarding && (
        <section className={styles.setup} aria-labelledby="dashboard-setup-title">
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.setupLabel}>Quick Setup</p>
              <h2 id="dashboard-setup-title">Get your first PR reviewed</h2>
            </div>
            {!hasInstall && (
              <div className={styles.setupActions}>
                <a className={styles.primary} href={installUrl} target="_blank" rel="noopener noreferrer">
                  <svg className="icon brand" aria-hidden="true"><use href="#github" /></svg>
                  Install GitHub App
                </a>
                <button type="button" className={styles.secondary} disabled={checkingSetup} onClick={checkInstallation}>
                  {checkingSetup ? 'Checking…' : 'Check connection'}
                </button>
              </div>
            )}
          </div>
          <ol className={styles.steps}>
            <li aria-current={setupStep === 1 ? 'step' : undefined}>
              <span className={styles.stepNumber} aria-hidden="true">{hasInstall ? '✓' : '1'}</span>
              <div>
                <strong>Connect GitHub App</strong>
                <p>{hasInstall ? 'Connected to your GitHub account.' : 'Give PRIX access to review your pull requests.'}</p>
              </div>
            </li>
            <li aria-current={setupStep === 2 ? 'step' : undefined}>
              <span className={styles.stepNumber} aria-hidden="true">{hasRepos ? '✓' : '2'}</span>
              <div>
                <strong>Enable a repository</strong>
                <p>
                  {hasRepos
                    ? `${activeInstalledRepos.length} ${activeInstalledRepos.length === 1 ? 'repository' : 'repositories'} enabled.`
                    : 'Choose a repository and select Enable PRIX.'}
                </p>
                {!hasRepos && activeTab !== 'repos' && (
                  <button type="button" className={styles.textAction} onClick={() => selectTab('repos')}>
                    View repositories
                  </button>
                )}
              </div>
            </li>
            <li aria-current={setupStep === 3 ? 'step' : undefined}>
              <span className={styles.stepNumber} aria-hidden="true">{hasReviewed ? '✓' : '3'}</span>
              <div>
                <strong>Open a pull request</strong>
                <p>{hasReviewed ? 'PRIX has reviewed a pull request.' : 'PRIX reviews new PRs automatically. Comment to request a review on demand.'}</p>
                <div className={styles.commands}>
                  <CommandChip command="!prix review" />
                  <CommandChip command="!prix help" />
                </div>
              </div>
            </li>
          </ol>
        </section>
      )}

      <section className={styles.overview} aria-label="Plan and workspace usage">
        <div className={styles.usage}>
          <div className={styles.planHead}>
            <h2>{meta.name} plan</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <p>
                {user.planExpiresAt
                  ? `${user.subscriptionId && user.subscriptionStatus === 'active' && !user.cancelAtPeriodEnd ? 'Renews' : 'Expires'} ${new Date(user.planExpiresAt).toLocaleDateString()}`
                  : 'Monthly cycle'}
              </p>
              <Link className="button outline small" href="/dashboard/plan">
                Know more about your plan
              </Link>
            </div>
          </div>
          <UsageMeter user={user} compact />
        </div>

        <dl className={styles.metrics}>
          <div>
            <dt>Active repositories</dt>
            <dd>{repoLimitLabel}</dd>
            {user.plan === 'free' && <dd><Link className={styles.textAction} href="/pricing">Compare plans <span aria-hidden="true">↗</span></Link></dd>}
          </div>
          <div>
            <dt>PRs reviewed</dt>
            <dd>{user.prsReviewed}</dd>
          </div>
        </dl>
      </section>

      <div className={styles.tabs} role="tablist" aria-label="Workspace tools">
        {DASHBOARD_TABS.map((t, index) => (
          <button
            key={t.key}
            id={`dashboard-tab-${t.key}`}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            aria-controls="dashboard-tab-panel"
            tabIndex={activeTab === t.key ? 0 : -1}
            onClick={() => selectTab(t.key)}
            onKeyDown={event => navigateTabs(event, index)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="dashboard-tab-panel" role="tabpanel" aria-labelledby={`dashboard-tab-${activeTab}`} tabIndex={0}>
        {activeTab === 'verify' && <VerificationJobs key={user.githubId} />}
        {activeTab === 'intel' &&
          (activeInstalledRepos.length > 0 ? (
            <RepoIntelligence key={'intel-' + user.githubId} repos={activeInstalledRepos} />
          ) : (
            <section className="app-card" style={{ marginBottom: 24 }}>
              <h2 style={{ margin: '0 0 6px', fontSize: 20 }}>Repository Intelligence</h2>
              <p className="app-stat-meta" style={{ margin: '0 0 12px' }}>
                Enable at least one repository with the GitHub App installed to run audits, memory rules, chat, and auto docs.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <button type="button" className="button primary small" onClick={() => selectTab('repos')}>
                  Enable a repository
                </button>
                <CommandChip command="!prix audit" />
                <CommandChip command="!prix ask How does auth work?" />
              </div>
            </section>
          ))}
        {activeTab === 'connected' && <ConnectedApps key={'conn-' + user.githubId} repos={activeInstalledRepos} />}
        {activeTab === 'autonomous' &&
          (activeInstalledRepos.length > 0 ? (
            <AutonomousRuns key={'auto-' + user.githubId} repos={activeInstalledRepos} />
          ) : (
            <section className="app-card" style={{ marginBottom: 24 }}>
              <h2 style={{ margin: '0 0 6px', fontSize: 20 }}>Autonomous Runs</h2>
              <p className="app-stat-meta" style={{ margin: '0 0 12px' }}>
                Enable a repository first to plan and approve bounded <code>!prix heal</code> and <code>!prix implement</code> runs.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <button type="button" className="button primary small" onClick={() => selectTab('repos')}>
                  Enable a repository
                </button>
                <CommandChip command="!prix completeness" />
              </div>
            </section>
          ))}
        {activeTab === 'team' && (
          <TeamOrganizations key={'teams-' + user.githubId} initialInviteToken={inviteParam} />
        )}
        {activeTab === 'repos' && (
          <>
            <section className={styles.repositories} aria-labelledby="dashboard-repositories-title">
              <div className={styles.listHeader}>
                <h2 id="dashboard-repositories-title">Repositories</h2>
                {repos.length > 0 && (
                  <span role="status">{hasFilters ? `${filteredRepos.length} of ${repos.length}` : repos.length}</span>
                )}
              </div>
              <div className={styles.toolbar}>
                <div className={styles.search}>
                  <svg className="icon" aria-hidden="true"><use href="#find" /></svg>
                  <input
                    className="app-input"
                    type="search"
                    aria-label="Search repositories"
                    placeholder="Search repositories…"
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                  />
                </div>
                <select
                  className="app-select"
                  aria-label="Sort repositories"
                  value={sortBy}
                  onChange={event => setSortBy(event.target.value as typeof sortBy)}
                >
                  <option value="date">Recently updated</option>
                  <option value="name-asc">Name A–Z</option>
                  <option value="name-desc">Name Z–A</option>
                </select>
                <button
                  type="button"
                  className={styles.secondary}
                  aria-pressed={filterSelected}
                  onClick={() => setFilterSelected(value => !value)}
                >
                  Selected only
                </button>
              </div>

              {(unavailableRepos.length > 0 || filteredRepos.length > 0) && (
                <ul className={styles.repoList} aria-label="GitHub repositories">
                  {unavailableRepos.map(name => (
                    <li key={name} className={styles.repo}>
                      <svg className="icon" aria-hidden="true"><use href="#folder" /></svg>
                      <div className={styles.repoInfo}>
                        <p className={styles.repoName}>{name}</p>
                        <p className={styles.repoMeta}>Saved · Unavailable</p>
                      </div>
                      <button className={styles.secondary} type="button" disabled={Boolean(busyRepo)}
                        onClick={() => toggleRepo({ id: 0, name, full_name: name, private: false, updated_at: '', appInstalled: false })}>
                        {busyRepo === name ? 'Saving…' : 'Remove selection'}
                      </button>
                    </li>
                  ))}
                  {filteredRepos.map(repo => {
                    const selected = user.selectedRepos.includes(repo.full_name);
                    const inactive = user.plan === 'free' && user.selectedRepos.indexOf(repo.full_name) >= FREE_MAX_REPOS;
                    const missingApp = repo.appInstalled === false;
                    return (
                      <li key={repo.id} className={styles.repo}>
                        <svg className="icon" aria-hidden="true"><use href="#folder" /></svg>
                        <div className={styles.repoInfo}>
                          <p className={styles.repoName}>{repo.full_name}</p>
                          <p className={styles.repoMeta}>
                            <span>{repo.private ? 'Private' : 'Public'}</span>
                            {repo.private && (user.plan === 'free' || user.plan === 'starter') && !selected && (
                              <span className={styles.repoWarning}>Pro required</span>
                            )}
                            {inactive && <span>Saved, inactive on Free</span>}
                            {missingApp && <span className={styles.repoWarning}>App not installed</span>}
                            {selected && !inactive && !missingApp && <span className={styles.repoEnabled}>Enabled</span>}
                            {repo.updated_at && <span>Updated {new Date(repo.updated_at).toLocaleDateString()}</span>}
                          </p>
                          {selected && !inactive && !missingApp && <PrixConfigEditor key={`${user.githubId}-${repo.id}`} repo={repo.full_name} repositoryId={repo.id} />}
                        </div>
                        <button
                          type="button"
                          className={selected || missingApp ? styles.secondary : styles.primary}
                          disabled={Boolean(busyRepo)}
                          onClick={() => toggleRepo(repo)}
                        >
                          {busyRepo === repo.full_name ? 'Saving…' : selected ? 'Disable' : missingApp ? 'Install App' : 'Enable PRIX'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {filteredRepos.length === 0 && (
                <div className={styles.empty}>
                  <svg className="icon" aria-hidden="true"><use href="#folder" /></svg>
                  <h3>{hasFilters ? 'No matching repositories' : hasInstall ? 'No repositories available' : 'Waiting for GitHub access'}</h3>
                  <p>{hasFilters ? 'Try a different search or clear your filters.' : hasInstall ? 'Give the app access to a repository in GitHub to see it here.' : 'Install the GitHub App and grant access to the repositories you want to review.'}</p>
                  {hasFilters ? (
                    <button className={styles.textAction} type="button" onClick={() => { setSearch(''); setFilterSelected(false); }}>
                      Clear filters
                    </button>
                  ) : hasInstall ? (
                    <a className={styles.textAction} href={installUrl} target="_blank" rel="noopener noreferrer">Manage GitHub access <span aria-hidden="true">↗</span></a>
                  ) : null}
                </div>
              )}
            </section>
            <EntitlementsCard key={'ent-' + user.githubId} />
          </>
        )}
      </div>

      {showSetupModal && (
        <DashboardDialog titleId="setup-app-modal-title" onClose={() => setDismissedSetupModal(true)}>
          <svg className={`icon brand ${styles.dialogIcon}`} aria-hidden="true"><use href="#github" /></svg>
          <h2 id="setup-app-modal-title">Connect GitHub</h2>
          <p>Install the PRIX GitHub App and choose which repositories it can access. PRIX checks for the connection when you return.</p>
          {message?.kind === 'warn' && <p className={styles.dialogError} role="alert">{message.text}</p>}
          <div className={styles.dialogActions}>
            <a className={styles.primary} href={installUrl} target="_blank" rel="noopener noreferrer">Install GitHub App</a>
            <button type="button" className={styles.secondary} disabled={checkingSetup} onClick={checkInstallation}>
              {checkingSetup ? 'Checking…' : 'Check connection'}
            </button>
            <button type="button" className={styles.textAction} onClick={() => setDismissedSetupModal(true)}>Skip for now</button>
          </div>
        </DashboardDialog>
      )}

      {installModalRepo && (
        <DashboardDialog titleId="install-modal-title" onClose={() => setInstallModalRepo(null)}>
          <svg className={`icon ${styles.dialogIcon}`} aria-hidden="true"><use href="#folder" /></svg>
          <h2 id="install-modal-title">Grant repository access</h2>
          <p>Add <strong>{installModalRepo.full_name}</strong> to the PRIX GitHub App installation so PRIX can review its pull requests.</p>
          {modalError && <p className={styles.dialogError} role="alert">{modalError}</p>}
          <div className={styles.dialogActions}>
            <a className={styles.primary} href={installUrl} target="_blank" rel="noopener noreferrer">Grant access on GitHub</a>
            <button type="button" className={styles.secondary} disabled={recheckingModal} onClick={recheckRepoAccess}>
              {recheckingModal ? 'Checking…' : 'Recheck access'}
            </button>
            <button type="button" className={styles.textAction} onClick={() => setInstallModalRepo(null)}>Cancel</button>
          </div>
        </DashboardDialog>
      )}

      {restrictionModal && (
        <DashboardDialog titleId="restriction-modal-title" onClose={() => setRestrictionModal(null)}>
          <svg className={`icon ${styles.dialogIcon}`} aria-hidden="true">
            <use href={restrictionModal.kind === 'private_repo' ? '#q-secure' : '#alert'} />
          </svg>
          <h2 id="restriction-modal-title">
            {restrictionModal.kind === 'private_repo'
              ? 'Private repository requires Pro'
              : 'Repository limit reached'}
          </h2>
          {restrictionModal.kind === 'private_repo' ? (
            <p>
              <strong>{restrictionModal.repoName}</strong> is a private repository. Your current{' '}
              <strong>{meta.name}</strong> plan only covers public repositories — upgrade to{' '}
              <strong>Pro</strong> or higher to enable PRIX on private repos.
            </p>
          ) : (
            <p>
              Your <strong>{meta.name}</strong> plan supports up to {FREE_MAX_REPOS} active
              repositories. Disable an existing repository or upgrade your plan to enable{' '}
              <strong>{restrictionModal.repoName}</strong>.
            </p>
          )}
          <div className={styles.dialogActions}>
            {restrictionModal.kind === 'private_repo' ? (
              <>
                <Link
                  className={styles.primary}
                  href={
                    user.plan === 'starter' &&
                    (user.subscriptionProvider === 'razorpay' || user.subscriptionProvider === 'paypal') &&
                    user.subscriptionStatus === 'active'
                      ? '/checkout?plan=pro&upgrade=true'
                      : '/checkout?plan=pro'
                  }
                  onClick={() => setRestrictionModal(null)}
                >
                  Upgrade to Pro
                </Link>
                <Link className={styles.secondary} href="/pricing" onClick={() => setRestrictionModal(null)}>
                  Compare plans
                </Link>
              </>
            ) : (
              <>
                <Link className={styles.primary} href="/pricing" onClick={() => setRestrictionModal(null)}>
                  Upgrade plan
                </Link>
                <Link
                  className={styles.secondary}
                  href="/dashboard/settings/billing"
                  onClick={() => setRestrictionModal(null)}
                >
                  Manage billing
                </Link>
              </>
            )}
            <button type="button" className={styles.textAction} onClick={() => setRestrictionModal(null)}>
              Close
            </button>
          </div>
        </DashboardDialog>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell ambient="dashboard">
      <Suspense fallback={<div className="wrap"><p className="app-subtitle">Loading dashboard…</p></div>}>
        <DashboardInner />
      </Suspense>
    </AppShell>
  );
}
