'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { FREE_MAX_REPOS, PLAN_META, type PlanTier } from '@/lib/pricing';

interface UserProfile {
  username: string;
  email: string | null;
  avatarUrl: string | null;
  plan: PlanTier;
  selectedRepos: string[];
  prsReviewed: number;
  usageLimitCap: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    fetch('/api/auth/user', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.authenticated || !data.user) {
          router.replace('/login');
          return;
        }
        setUser(data.user);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!user) {
    return (
      <AppShell>
        <div className="wrap"><p className="app-subtitle">Loading profile…</p></div>
      </AppShell>
    );
  }

  const meta = PLAN_META[user.plan] || PLAN_META.free;

  return (
    <AppShell>
      <div className="wrap">
        <div className="app-head">
          <div>
            <span className="app-eyebrow">Account</span>
            <h1 className="app-title">Your <em>Profile</em></h1>
          </div>
          <nav className="app-subnav" aria-label="Dashboard sections">
            <Link href="/dashboard">Repositories</Link>
            <Link href="/dashboard/profile" aria-current="page">Profile</Link>
            <Link href="/dashboard/settings/billing">Billing</Link>
            <Link href="/affiliate">Affiliate</Link>
          </nav>
        </div>

        <div className="app-grid app-grid-2">
          <div className="app-card" style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
            {user.avatarUrl && (
              <img
                src={user.avatarUrl}
                alt={user.username}
                style={{ width: 68, height: 68, borderRadius: '50%', border: '1px solid var(--line)' }}
              />
            )}
            <div>
              <h2 style={{ margin: 0, fontFamily: 'Bricolage, sans-serif', color: 'var(--ink)' }}>
                @{user.username}
              </h2>
              <p className="app-stat-meta" style={{ margin: '4px 0 8px' }}>{user.email || 'No public email'}</p>
              <span className="app-badge app-badge-volt">{meta.name} · {meta.capUsd}</span>
            </div>
          </div>

          <div className="app-card">
            <div className="app-stat-label">Usage Overview</div>
            <div className="app-stat-value">{user.prsReviewed} PRs analyzed</div>
            <div className="app-stat-meta">
              Repositories: {user.selectedRepos.length} / {user.plan === 'free' ? FREE_MAX_REPOS : 'Unlimited'} · Monthly limit cap: {user.usageLimitCap}
            </div>
          </div>
        </div>

        <div className="app-card" style={{ marginTop: 20 }}>
          <div className="app-stat-label" style={{ marginBottom: 12 }}>Selected Repositories</div>
          {user.selectedRepos.length === 0 ? (
            <p className="app-subtitle">No repositories enabled yet. Head back to the dashboard to pick repos.</p>
          ) : (
            <div className="app-repo-list">
              {user.selectedRepos.map((repo) => (
                <div key={repo} className="app-repo-row selected">
                  <span className="app-repo-name">{repo}</span>
                  <span className="app-badge app-badge-green">Active</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
