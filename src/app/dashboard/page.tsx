'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { FREE_MAX_REPOS, PLAN_META, type PlanTier } from '@/lib/pricing';

interface UserProfile {
  githubId: number;
  username: string;
  email: string | null;
  avatarUrl: string | null;
  plan: PlanTier;
  selectedRepos: string[];
  githubInstallationId: number | null;
  installationStatus: string;
  prsReviewed: number;
  planExpiresAt: string | null;
  subscriptionProvider: string | null;
}

interface RepoItem {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  updated_at: string;
  html_url?: string;
}

function DashboardInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [repos, setRepos] = useState<RepoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyRepo, setBusyRepo] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const [search, setSearch] = useState('');
  const [filterSelected, setFilterSelected] = useState(false);
  const [sortBy, setSortBy] = useState<'date' | 'name-asc' | 'name-desc'>('date');

  const loadUserAndRepos = useCallback(async () => {
    const userRes = await fetch('/api/auth/user', { credentials: 'include' });
    if (!userRes.ok) {
      router.replace('/login');
      return;
    }
    const userData = await userRes.json();
    if (!userData?.authenticated || !userData.user) {
      router.replace('/login');
      return;
    }
    setUser(userData.user);

    const repoRes = await fetch('/api/github/repos', { credentials: 'include' });
    if (repoRes.ok) {
      const repoData = await repoRes.json();
      setRepos(Array.isArray(repoData?.repos) ? repoData.repos : []);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const instId = params.get('installation_id');
        if (instId) {
          await fetch('/api/github/mount', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ installationId: Number(instId) }),
          });
        }
        if (active) await loadUserAndRepos();
      } catch {
        if (active) setMessage({ kind: 'warn', text: 'Failed to load dashboard data.' });
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [loadUserAndRepos, params]);

  const checkInstallation = async () => {
    setMessage(null);
    const res = await fetch('/api/github/discover-installation', { credentials: 'include' });
    const data = await res.json();
    if (data?.found) {
      setMessage({ kind: 'ok', text: 'GitHub App connected successfully.' });
      await loadUserAndRepos();
    } else {
      setMessage({ kind: 'warn', text: 'GitHub App installation not found yet. Install it first and retry.' });
    }
  };

  const toggleRepo = async (repo: RepoItem) => {
    if (!user) return;
    const isSelected = user.selectedRepos.includes(repo.full_name);
    const action = isSelected ? 'remove' : 'add';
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
        setMessage({ kind: 'warn', text: data?.error || 'Could not update repository.' });
        return;
      }
      setUser({ ...user, selectedRepos: data.selectedRepos || [] });
    } catch {
      setMessage({ kind: 'warn', text: 'Network error while updating repository.' });
    } finally {
      setBusyRepo(null);
    }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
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
      return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
    });
  }, [repos, search, filterSelected, sortBy, user?.selectedRepos]);

  if (loading || !user) {
    return (
      <div className="wrap">
        <p className="app-subtitle">Loading your workspace…</p>
      </div>
    );
  }

  const meta = PLAN_META[user.plan] || PLAN_META.free;
  const repoLimitLabel = user.plan === 'free' ? `${user.selectedRepos.length} / ${FREE_MAX_REPOS}` : `${user.selectedRepos.length} / ∞`;
  const appSlug = process.env.NEXT_PUBLIC_GITHUB_APP_NAME || 'prix-ai-automation';

  return (
    <div className="wrap">
      <div className="app-head">
        <div>
          <span className="app-eyebrow">Workspace · @{user.username}</span>
          <h1 className="app-title">
            Your <em>Dashboard</em>
          </h1>
          <p className="app-subtitle">
            Manage connected repositories, GitHub App status, and your 30% AI budget-cap plan.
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
              href={`https://github.com/apps/${appSlug}/installations/new`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Install GitHub App
            </a>
            <button type="button" className="button outline small" onClick={checkInstallation}>
              I&apos;ve installed — Check
            </button>
          </div>
        </div>
      )}

      <div className="app-grid app-grid-3" style={{ marginBottom: 28 }}>
        <div className="app-card app-card-accent">
          <div className="app-stat-label">Current Plan</div>
          <div className="app-stat-value" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>{meta.name}</span>
            <span className="app-badge app-badge-volt">{meta.capUsd}</span>
          </div>
          <div className="app-stat-meta">
            {user.planExpiresAt
              ? `${user.subscriptionProvider ? 'Renews' : 'Expires'} ${new Date(user.planExpiresAt).toLocaleDateString()}`
              : meta.prsCovered}
          </div>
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

        {filteredRepos.length === 0 ? (
          <p className="app-subtitle">No repositories match your filter yet.</p>
        ) : (
          <div className="app-repo-list">
            {filteredRepos.map((repo) => {
              const selected = user.selectedRepos.includes(repo.full_name);
              return (
                <div key={repo.id} className={`app-repo-row${selected ? ' selected' : ''}`}>
                  <div>
                    <div className="app-repo-name">{repo.full_name}</div>
                    <div className="app-repo-meta">
                      <span className={`app-badge ${repo.private ? '' : 'app-badge-green'}`}>
                        {repo.private ? 'Private' : 'Public'}
                      </span>
                      {repo.updated_at && (
                        <span>Updated {new Date(repo.updated_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`button small ${selected ? 'outline' : 'dark'}`}
                    disabled={busyRepo === repo.full_name}
                    onClick={() => toggleRepo(repo)}
                  >
                    {busyRepo === repo.full_name ? 'Saving…' : selected ? 'Disable' : 'Enable PRIX'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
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
