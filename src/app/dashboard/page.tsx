'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const [recheckingModal, setRecheckingModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [dismissedSetupModal, setDismissedSetupModal] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(false);
  const inviteParam = params.get('invite') || '';
  const [activeTab, setActiveTab] = useState<DashboardTab>(() =>
    inviteParam ? 'team' : parseDashboardTab(params.get('tab')),
  );

  useEffect(() => {
    const rawTab = params.get('tab');
    if (inviteParam) {
      setActiveTab('team');
    } else if (rawTab) {
      setActiveTab(parseDashboardTab(rawTab));
    }
  }, [params, inviteParam]);

  const selectTab = (next: DashboardTab) => {
    setActiveTab(next);
    const sp = new URLSearchParams(params.toString());
    if (next === 'repos') sp.delete('tab');
    else sp.set('tab', next);
    const qs = sp.toString();
    router.replace(qs ? `/dashboard?${qs}` : '/dashboard', { scroll: false });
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
  const showOnboarding = !hasInstall || user.selectedRepos.length === 0 || params.get('pending_install') === 'true';
  const showSetupModal = !hasInstall && !dismissedSetupModal && !installModalRepo;

  return (
    <div className="wrap">
      <div className="app-head">
        <div>
          <span className="app-eyebrow">Workspace · @{user.username}</span>
          <h1 className="app-title">
            Your <em>Dashboard</em>
          </h1>
          <p className="app-subtitle">
            Manage connected repositories, GitHub App status, and your monthly usage.
          </p>
        </div>

        <nav className="app-subnav" aria-label="Dashboard sections">
          <Link href="/dashboard" aria-current="page">Repositories</Link>
          <Link href="/dashboard/profile">Profile</Link>
          <Link href="/dashboard/settings/billing">Billing</Link>
          <Link href="/affiliate">Affiliate</Link>
        </nav>
      </div>

      {message && (
        <div className={`app-banner ${message.kind === 'warn' ? 'app-banner-warn' : 'app-banner-ok'}`}>
          <span>{message.text}</span>
          <button type="button" className="button outline small" onClick={() => setMessage(null)}>
            Dismiss
          </button>
        </div>
      )}

      {showOnboarding && (
        <section className="app-card app-card-accent" style={{ marginBottom: 24 }} aria-label="Getting started">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <div>
              <div className="app-stat-label">Quick Setup</div>
              <h2 style={{ margin: '4px 0 0', fontSize: 18, color: 'var(--ink)' }}>
                Get your first PR reviewed in 3 steps
              </h2>
            </div>
            {!hasInstall && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a className="button primary small" href={installUrl} target="_blank" rel="noopener noreferrer">
                  Install GitHub App
                </a>
                <button type="button" className="button outline small" onClick={checkInstallation}>
                  Refresh status
                </button>
              </div>
            )}
          </div>
          <div className="app-steps">
            <div className={`app-step${hasInstall ? ' done' : ''}`}>
              <span className="app-step-num">{hasInstall ? 'Step 1 · Done' : 'Step 1'}</span>
              <strong>Connect GitHub App</strong>
              <span className="app-stat-meta">
                {hasInstall
                  ? 'App connected to your GitHub account.'
                  : 'Install PRIX on your account so it can read PRs and post comments.'}
              </span>
            </div>
            <div className={`app-step${user.selectedRepos.length > 0 ? ' done' : ''}`}>
              <span className="app-step-num">{user.selectedRepos.length > 0 ? 'Step 2 · Done' : 'Step 2'}</span>
              <strong>Enable a repository</strong>
              <span className="app-stat-meta">
                {user.selectedRepos.length > 0
                  ? `${user.selectedRepos.length} repo${user.selectedRepos.length === 1 ? '' : 's'} enabled.`
                  : 'Click Enable PRIX on any repo below to start automatic reviews.'}
              </span>
              {user.selectedRepos.length === 0 && activeTab !== 'repos' && (
                <button type="button" className="button outline small" onClick={() => selectTab('repos')}>
                  Go to Repositories
                </button>
              )}
            </div>
            <div className="app-step">
              <span className="app-step-num">Step 3</span>
              <strong>Open a PR or run a command</strong>
              <span className="app-stat-meta">PRIX reviews new PRs automatically, or comment:</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <CommandChip command="!prix review" />
                <CommandChip command="!prix help" />
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="app-grid app-grid-3" style={{ marginBottom: 24 }}>
        <div className="app-card app-card-accent">
          <div className="app-stat-label">Current Plan</div>
          <div className="app-stat-value" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>{meta.name}</span>
          </div>
          <div className="app-stat-meta" style={{ marginBottom: 6 }}>
            {user.planExpiresAt
              ? `${user.subscriptionId && user.subscriptionStatus==='active'&&!user.cancelAtPeriodEnd ? 'Renews' : 'Expires'} ${new Date(user.planExpiresAt).toLocaleDateString()}`
              : 'Monthly cycle'}
          </div>
          <UsageMeter user={user} compact />
        </div>

        <div className="app-card">
          <div className="app-stat-label">Active Repositories</div>
          <div className="app-stat-value">{repoLimitLabel}</div>
          <div className="app-stat-meta">
            {user.plan === 'free' ? (
              <Link href="/pricing" style={{ color: 'var(--ink)' }}>Upgrade for unlimited repos →</Link>
            ) : (
              'Unlimited repo monitoring enabled'
            )}
          </div>
        </div>

        <div className="app-card">
          <div className="app-stat-label">PRs Reviewed</div>
          <div className="app-stat-value">{user.prsReviewed}</div>
          <div className="app-stat-meta">
            <button
              type="button"
              onClick={logout}
              style={{ background: 'none', border: 0, padding: 0, color: 'var(--soft)', cursor: 'pointer', textDecoration: 'underline' }}
            >
              Sign out
            </button>
          </div>
        </div>
      </div>

      <div className="app-tabs" role="tablist" aria-label="Workspace tools">
        {DASHBOARD_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            className="app-tab-btn"
            onClick={() => selectTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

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
          <EntitlementsCard key={'ent-' + user.githubId} />
          <div className="app-card">
        <div className="app-toolbar">
          <input
            className="app-input"
            style={{ flex: '1 1 240px', maxWidth: 420 }}
            type="search"
            placeholder="Search repositories…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="app-select"
            style={{ width: 'auto' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'name-asc' | 'name-desc')}
          >
            <option value="date">Recently updated</option>
            <option value="name-asc">Name A → Z</option>
            <option value="name-desc">Name Z → A</option>
          </select>
          <button
            type="button"
            className={`button small ${filterSelected ? 'primary' : 'outline'}`}
            onClick={() => setFilterSelected((v) => !v)}
          >
            {filterSelected ? 'Showing selected' : 'Selected only'}
          </button>
        </div>

        {user.selectedRepos.filter(name=>!repos.some(r=>r.full_name===name)).map(name=>
          <div key={name} className="app-repo-row"><span>{name} · Saved, unavailable</span>
            <button className="button outline small" disabled={Boolean(busyRepo)}
              onClick={()=>toggleRepo({id:0,name,full_name:name,private:false,updated_at:'',appInstalled:false})}>Remove selection</button>
          </div>)}
        {filteredRepos.length === 0 ? (
          <p className="app-subtitle">No repositories match your filter yet.</p>
        ) : (
          <div className="app-repo-list">
            {filteredRepos.map((repo) => {
              const selected = user.selectedRepos.includes(repo.full_name);
              const inactive=user.plan==='free' && user.selectedRepos.indexOf(repo.full_name)>=FREE_MAX_REPOS;
              const missingApp = repo.appInstalled === false;
              return (
                <div key={repo.id} className={`app-repo-row${selected ? ' selected' : ''}`}>
                  <div>
                    <div className="app-repo-name">{repo.full_name}</div>
                    {selected && !inactive && !missingApp && <PrixConfigEditor key={user.githubId+'-'+repo.id} repo={repo.full_name} repositoryId={repo.id} />}
                    <div className="app-repo-meta">
                      <span className={`app-badge ${repo.private ? '' : 'app-badge-green'}`}>
                        {repo.private ? 'Private' : 'Public'}
                      </span>
                      {inactive&&<span>Saved, inactive on Free</span>}
                      {missingApp && (
                        <span
                          className="app-badge"
                          style={{
                            background: 'rgba(180, 35, 24, 0.1)',
                            color: '#b42318',
                            border: '1px solid rgba(180, 35, 24, 0.25)',
                          }}
                        >
                          App not installed
                        </span>
                      )}
                      {repo.updated_at && (
                        <span>Updated {new Date(repo.updated_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`button small ${selected ? 'outline' : missingApp ? 'outline' : 'dark'}`}
                    disabled={Boolean(busyRepo)}
                    onClick={() => toggleRepo(repo)}
                    style={
                      missingApp && !selected
                        ? { borderColor: 'rgba(180, 35, 24, 0.35)', color: '#b42318' }
                        : undefined
                    }
                  >
                    {busyRepo === repo.full_name
                      ? 'Saving…'
                      : selected
                      ? 'Disable'
                      : missingApp
                      ? 'Install App'
                      : 'Enable PRIX'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
          </div>
        </>
      )}

      {showSetupModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="setup-app-modal-title"
          onClick={() => setDismissedSetupModal(true)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(18, 12, 24, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="app-card app-card-accent"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 480, width: '100%', boxShadow: '0 24px 64px rgba(0, 0, 0, 0.28)' }}
          >
            <div className="app-stat-label" style={{ marginBottom: 6 }}>
              Step 1 of 2 · Connect GitHub App
            </div>
            <h2
              id="setup-app-modal-title"
              style={{ margin: '0 0 8px', fontFamily: 'Bricolage, sans-serif', color: 'var(--ink)', fontSize: '1.35rem' }}
            >
              Install &amp; mount <em>PRIX</em> on GitHub
            </h2>
            <p className="app-subtitle" style={{ margin: '0 0 16px', fontSize: 14 }}>
              Install the PRIX GitHub App on your account and choose which repositories it can access.
              When you return to this tab, PRIX connects automatically.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="button outline small"
                onClick={() => setDismissedSetupModal(true)}
              >
                Skip for now
              </button>
              <button
                type="button"
                className="button outline small"
                disabled={checkingSetup}
                onClick={checkInstallation}
              >
                {checkingSetup ? 'Checking…' : "I've installed it — Mount now"}
              </button>
              <a
                className="button primary small"
                href={installUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Install GitHub App
              </a>
            </div>
          </div>
        </div>
      )}

      {installModalRepo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-modal-title"
          onClick={() => setInstallModalRepo(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(18, 12, 24, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="app-card"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 460, width: '100%', boxShadow: '0 24px 64px rgba(0, 0, 0, 0.28)' }}
          >
            <div className="app-stat-label" style={{ color: '#b42318', marginBottom: 6 }}>
              GitHub App access required
            </div>
            <h2
              id="install-modal-title"
              style={{ margin: '0 0 8px', fontFamily: 'Bricolage, sans-serif', color: 'var(--ink)', fontSize: '1.3rem' }}
            >
              Grant PRIX access to <em>{installModalRepo.name}</em>
            </h2>
            <p className="app-subtitle" style={{ margin: '0 0 16px', fontSize: 14 }}>
              The PRIX GitHub App isn&apos;t installed on <strong>{installModalRepo.full_name}</strong> yet.
              Add this repository in your GitHub App settings so PRIX can review its pull requests.
            </p>

            {modalError && (
              <div className="app-banner app-banner-warn" style={{ marginBottom: 14, fontSize: 13 }}>
                <span>{modalError}</span>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="button outline small"
                onClick={() => setInstallModalRepo(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="button outline small"
                disabled={recheckingModal}
                onClick={recheckRepoAccess}
              >
                {recheckingModal ? 'Checking…' : 'Recheck access'}
              </button>
              <a
                className="button primary small"
                href={installUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Grant access on GitHub
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="wrap"><p className="app-subtitle">Loading dashboard…</p></div>}>
        <DashboardInner />
      </Suspense>
    </AppShell>
  );
}
