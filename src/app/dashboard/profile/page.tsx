'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { UsageMeter } from '@/components/dashboard/UsageMeter';
import { useAuth } from '@/components/providers/AuthProvider';
import { FREE_MAX_REPOS, PLAN_META } from '@/lib/pricing';

function SignOutIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      router.replace('/login');
    } catch { setSigningOut(false); window.alert('Could not sign out. Please retry.');
    }
  };

  const loginUrl = '/login?next=%2Fdashboard%2Fprofile';

  useEffect(() => {
    if (!loading && !user) {
      router.replace(loginUrl);
    }
  }, [loading, user, router]);

  if (!user) {
    return (
      <AppShell>
        <div className="wrap" style={{ maxWidth: 680 }}>
          <div className="app-card">
            <div className="app-stat-label" style={{ marginBottom: 6 }}>Account</div>
            <p className="app-subtitle" style={{ margin: '0 0 14px' }}>
              {loading ? 'Loading profile…' : 'Sign in with GitHub to view your profile.'}
            </p>
            {!loading && (
              <Link className="button dark small" href={loginUrl}>
                Sign in with GitHub
              </Link>
            )}
          </div>
        </div>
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
              <span className="app-badge app-badge-volt">{meta.name}</span>
            </div>
          </div>

          <div className="app-card">
            <div className="app-stat-label">Monthly Usage</div>
            <UsageMeter user={user} />
            <div className="app-stat-meta" style={{ marginTop: 10 }}>
              Repositories: {user.selectedRepos.length} / {user.plan === 'free' ? FREE_MAX_REPOS : 'Unlimited'}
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

        <div
          className="app-card"
          style={{
            marginTop: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div className="app-stat-label">Session</div>
            <p className="app-stat-meta" style={{ margin: '4px 0 0' }}>
              Sign out of PRIX on this browser. Your repositories and plan stay saved.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="button small"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'transparent',
              color: '#b42318',
              border: '1px solid rgba(180, 35, 24, 0.35)',
              fontWeight: 600,
              cursor: signingOut ? 'wait' : 'pointer',
              opacity: signingOut ? 0.65 : 1,
            }}
          >
            <SignOutIcon />
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      </div>
    </AppShell>
  );
}
