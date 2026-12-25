'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const errorParam = params.get('error');
  const msgParam = params.get('message');

  useEffect(() => {
    let alive = true;
    fetch('/api/auth/user', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive) return;
        if (data?.authenticated) {
          router.replace('/dashboard');
        } else {
          setChecking(false);
        }
      })
      .catch(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
  }, [router]);

  const startGithubOAuth = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/github', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        setError(data?.error || 'Unable to start GitHub sign-in.');
        setLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError('Unable to reach authentication server.');
      setLoading(false);
    }
  };

  return (
    <div className="wrap app-center">
      <div className="app-auth-card">
        <span className="app-eyebrow" style={{ justifyContent: 'center' }}>
          PRIX Authentication
        </span>
        <h1 className="app-title" style={{ fontSize: '2rem', marginBottom: 10 }}>
          Sign in with <em>GitHub</em>
        </h1>
        <p className="app-subtitle" style={{ margin: '0 auto 26px', maxWidth: '36ch' }}>
          Connect your repositories, manage your 30% AI budget caps, and track referrals in one place.
        </p>

        {(error || errorParam) && (
          <div className="app-banner app-banner-warn" style={{ textAlign: 'left', marginBottom: 18 }}>
            <span>{error || `Sign-in failed (${errorParam}). Please try again.`}</span>
          </div>
        )}

        {msgParam === 'auth_required_purchase' && (
          <div className="app-banner" style={{ textAlign: 'left', marginBottom: 18 }}>
            <span>Please sign in with GitHub before completing checkout.</span>
          </div>
        )}

        <button
          type="button"
          className="button dark"
          style={{ width: '100%', justifyContent: 'center' }}
          disabled={loading || checking}
          onClick={startGithubOAuth}
        >
          {checking ? 'Checking session…' : loading ? 'Redirecting to GitHub…' : 'Continue with GitHub'}
        </button>

        <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 20, lineHeight: 1.5 }}>
          Secured with HMAC-signed HttpOnly cookies. By continuing, you agree to our{' '}
          <Link href="/legal/terms" style={{ color: 'var(--ink)' }}>
            Terms
          </Link>{' '}
          and{' '}
          <Link href="/legal/privacy" style={{ color: 'var(--ink)' }}>
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="wrap app-center"><p className="app-subtitle">Loading…</p></div>}>
        <LoginInner />
      </Suspense>
    </AppShell>
  );
}
