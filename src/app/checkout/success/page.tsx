'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/components/providers/AuthProvider';
function SuccessInner() {
  const params = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'ok' | 'auth' | 'error'>('verifying');
  const [error, setError] = useState<string | null>(null);
  const { refresh } = useAuth();
  const qs = params.toString();
  const loginUrl = `/login?next=${encodeURIComponent(qs ? `/checkout/success?${qs}` : '/checkout/success')}`;
  useEffect(() => {
    setStatus('verifying');
    setError(null);
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const upgrade = params.get('upgrade') === 'true';
    const id = params.get(upgrade ? 'token' : 'subscription_id');
    async function confirm(attempt = 0) {
      try {
        if (!id) throw new Error();
        const res = await fetch(upgrade ? '/api/paypal/capture-upgrade' : '/api/paypal/verify-payment', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            upgrade
              ? { orderId: id }
              : { subscription_id: id, plan: params.get('plan'), region: params.get('region') },
          ),
        });
        if (!active) return;
        if (res.status === 401) {
          setStatus('auth');
          return;
        }
        if (res.status === 202 && attempt < 8) {
          timer = setTimeout(() => void confirm(attempt + 1), 2500);
          return;
        }
        const data = await res.json();
        if (!res.ok || !data.success || !data.plan || (await refresh(true))?.plan !== data.plan) throw new Error();
        if (active) setStatus('ok');
      } catch {
        if (active) {
          setError('Payment has not been confirmed. Check Billing or reload this page.');
          setStatus('error');
        }
      }
    }
    timer = setTimeout(() => void confirm(), 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [params, refresh]);

  return (
    <div className="wrap app-center">
      <div className="app-auth-card">
        <span className="app-eyebrow" style={{ justifyContent: 'center' }}>
          Checkout
        </span>
        {status === 'verifying' && (
          <>
            <h1 className="app-title" style={{ fontSize: '1.9rem' }}>
              Verifying payment…
            </h1>
            <p className="app-subtitle" style={{ marginTop: 10 }}>
              Confirming your subscription securely with our backend.
            </p>
          </>
        )}
        {status === 'ok' && (
          <>
            <h1 className="app-title" style={{ fontSize: '1.9rem' }}>
              You&apos;re <em>all set!</em>
            </h1>
            <p className="app-subtitle" style={{ margin: '10px auto 22px' }}>
              Your plan is active.
            </p>
            <Link className="button primary" href="/dashboard?refresh=true">
              Open Dashboard
            </Link>
          </>
        )}
        {status === 'auth' && (
          <>
            <h1 className="app-title" style={{ fontSize: '1.9rem' }}>
              Sign in to <em>confirm</em>
            </h1>
            <p className="app-subtitle" style={{ margin: '10px auto 22px' }}>
              Your session expired while returning from checkout. Sign in with GitHub and we&apos;ll finish verifying your payment right away.
            </p>
            <Link className="button dark" href={loginUrl}>
              Sign in with GitHub
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <h1 className="app-title" style={{ fontSize: '1.9rem' }}>
              Verification <em>pending</em>
            </h1>
            <p className="app-subtitle" style={{ margin: '10px auto 22px' }}>
              {error}
            </p>
            <Link className="button outline" href="/dashboard/settings/billing">
              Go to Billing
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="wrap app-center">
            <p className="app-subtitle">Loading…</p>
          </div>
        }
      >
        <SuccessInner />
      </Suspense>
    </AppShell>
  );
}
