'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/components/providers/AuthProvider';
import { PLAN_META, type PaidPlan } from '@/lib/pricing';
import { isSafeRelativePath } from '@/lib/security';

function GitHubIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { authenticated, loading: checking } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errorParam = params.get('error');
  const msgParam = params.get('message');
  const rawNext = params.get('next');
  const candidateNext = isSafeRelativePath(rawNext, '');
  const safeNext =
    candidateNext &&
    !candidateNext.startsWith('/login') &&
    !candidateNext.startsWith('/api/')
      ? candidateNext
      : '';

  const checkoutPlanLabel = (() => {
    if (!safeNext.startsWith('/checkout')) return null;
    try {
      const qs = safeNext.includes('?') ? safeNext.slice(safeNext.indexOf('?')) : '';
      const sp = new URLSearchParams(qs);
      const p = sp.get('plan') as PaidPlan | null;
      if (p && p in PLAN_META) return PLAN_META[p].name;
    } catch {}
    return null;
  })();

  const returnNotice = (() => {
    if (checkoutPlanLabel) {
      return `Sign in with GitHub to continue checking out ${checkoutPlanLabel}. You'll come right back here.`;
    }
    if (msgParam === 'auth_required_purchase' || safeNext.startsWith('/checkout/success')) {
      return safeNext.startsWith('/checkout/success')
        ? "Sign in with GitHub to finish confirming your payment. You'll come right back here."
        : 'Please sign in with GitHub before completing checkout.';
    }
    if (safeNext === '/affiliate' || safeNext.startsWith('/affiliate?')) {
      return "Sign in with GitHub to view your affiliate link and claim rewards. You'll come right back here.";
    }
    if (safeNext.startsWith('/dashboard/settings/billing')) {
      return "Sign in with GitHub to manage your billing and subscription. You'll come right back here.";
    }
    if (safeNext.startsWith('/dashboard/profile')) {
      return "Sign in with GitHub to view your profile. You'll come right back here.";
    }
    if (safeNext.startsWith('/dashboard') && safeNext.includes('invite=')) {
      return "Sign in with GitHub to accept your team invitation. You'll come right back here.";
    }
    if (safeNext.startsWith('/dashboard')) {
      return "Sign in with GitHub to open your dashboard. You'll come right back here.";
    }
    return null;
  })();

  useEffect(() => {
    if (!checking && authenticated) {
      router.replace(safeNext || '/dashboard');
    }
  }, [checking, authenticated, router, safeNext]);

  const startGithubOAuth = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = safeNext
        ? `/api/auth/github?next=${encodeURIComponent(safeNext)}`
        : '/api/auth/github';
      const res = await fetch(endpoint, { credentials: 'include' });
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
        <div
          aria-label="PRIX"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <svg
            viewBox="0 0 42 36"
            width="28"
            height="24"
            aria-hidden="true"
            style={{ color: 'var(--ink)' }}
          >
            <use href="#prix-path" />
          </svg>
          <svg
            viewBox="0 0 224 70"
            width="78"
            height="24"
            aria-hidden="true"
            style={{ display: 'block' }}
          >
            <use href="#prix-matrix-lit" style={{ fill: 'var(--ink)' }} />
          </svg>
        </div>

        <h1 className="app-title" style={{ fontSize: '2rem', marginBottom: 10 }}>
          Sign in with <em>GitHub</em>
        </h1>
        <p className="app-subtitle" style={{ margin: '0 auto 26px', maxWidth: '38ch' }}>
          Sign in to secure your repositories, automate PR reviews, and keep every merge production-ready.
        </p>

        {(error || errorParam) && (
          <div className="app-banner app-banner-warn" style={{ textAlign: 'left', marginBottom: 18 }}>
            <span>{error || `Sign-in failed (${errorParam}). Please try again.`}</span>
          </div>
        )}

        {returnNotice && (
          <div className="app-banner" style={{ textAlign: 'left', marginBottom: 18 }}>
            <span>{returnNotice}</span>
          </div>
        )}

        <button
          type="button"
          className="button dark"
          style={{ width: '100%', justifyContent: 'center', gap: 10 }}
          disabled={loading || checking}
          onClick={startGithubOAuth}
        >
          <GitHubIcon />
          <span>{checking ? 'Checking session…' : loading ? 'Redirecting to GitHub…' : 'Continue with GitHub'}</span>
        </button>

        {checkoutPlanLabel && (
          <p style={{ marginTop: 14, marginBottom: 0 }}>
            <Link href="/pricing" style={{ fontSize: 13, color: 'var(--soft)' }}>
              ← Back to pricing
            </Link>
          </p>
        )}

        <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 20, lineHeight: 1.5 }}>
          By continuing, you agree to our{' '}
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
