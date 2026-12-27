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
import { useAuth, type AuthUser } from '@/components/providers/AuthProvider';
import { FREE_MAX_REPOS, PLAN_META } from '@/lib/pricing';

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

  const requestEpoch=useRef(0);
  const loadUserAndRepos = useCallback(async (force = false): Promise<RepoItem[]> => {
    const epoch=++requestEpoch.current;
    const profile = await refreshAuth(force);
    if(epoch!==requestEpoch.current)return [];
    if (!profile) {
      router.replace('/login');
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
    if (repoRes.status === 401) {await signOut(); router.replace('/login');}
    else setMessage({kind:'warn', text:'GitHub unavailable. Please retry.'});
    return [];
  }, [refreshAuth, router, signOut]);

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
    const res = await fetch('/api/github/discover-installation', { method:'POST', credentials: 'include' }).catch(()=>null);
    const data = await res?.json().catch(()=>null);
    if (!res?.ok || !data) return setMessage({kind:'warn',text:'Unable to check GitHub. Please retry.'});
    if (data?.found) {
      setMessage({ kind: 'ok', text: 'GitHub App connected successfully.' });
      await loadUserAndRepos(true).catch(()=>setMessage({kind:'warn',text:'Unable to refresh repositories.'}));
    } else {
      setMessage({ kind: 'warn', text: 'GitHub App installation not found yet. Install it first and retry.' });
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
      <div className="wrap">
        <p className="app-subtitle">{message?.text || 'Loading your workspace…'}</p>
      </div>
    );
  }

  const meta = PLAN_META[user.plan] || PLAN_META.free;
  const repoLimitLabel = user.plan === 'free' ? `${Math.min(user.selectedRepos.length,FREE_MAX_REPOS)} / ${FREE_MAX_REPOS}` : `${user.selectedRepos.length} / ∞`;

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

      {(!user.githubInstallationId || user.installationStatus !== 'connected') && (
        <div className="app-banner app-banner-warn">
          <div>
            <strong>Connect the PRIX GitHub App</strong>
            <div style={{ fontSize: 13, color: 'var(--soft)', marginTop: 2 }}>
              Install the app on your account or organization so PRIX can review pull requests.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a
              className="button primary small"
              href={installUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Install GitHub App
            </a>
            <button type="button" className="button outline small" onClick={checkInstallation}>
              Refresh status
            </button>
          </div>
        </div>
      )}

      <div className="app-grid app-grid-3" style={{ marginBottom: 28 }}>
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
            {user.plan === 'free' ? 'Upgrade for unlimited repos' : 'Unlimited repo monitoring enabled'}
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

      <EntitlementsCard key={'ent-' + user.githubId} />
      <VerificationJobs key={user.githubId} />
      <RepoIntelligence
        key={'intel-' + user.githubId}
        repos={repos.filter((r) => user.selectedRepos.includes(r.full_name) && r.appInstalled !== false)}
      />
      <ConnectedApps
        key={'conn-' + user.githubId}
        repos={repos.filter((r) => user.selectedRepos.includes(r.full_name) && r.appInstalled !== false)}
      />
      <AutonomousRuns
        key={'auto-' + user.githubId}
        repos={repos.filter((r) => user.selectedRepos.includes(r.full_name) && r.appInstalled !== false)}
      />
      <TeamOrganizations key={'teams-' + user.githubId} />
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
