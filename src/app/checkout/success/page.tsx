'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';

function SuccessInner() {
  const params = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'ok' | 'error'>('verifying');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const subscriptionId = params.get('subscription_id');
    const plan = params.get('plan') || 'pro';
    const region = params.get('region') || 'US';

    if (!subscriptionId) {
      setStatus('ok');
      return;
    }

    fetch('/api/paypal/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ subscription_id: subscriptionId, plan, region }),
    })
      .then(async (res) => {
        if (res.ok) {
          setStatus('ok');
        } else {
          const data = await res.json().catch(() => ({}));
          setError(data?.error || 'Could not confirm PayPal payment yet.');
          setStatus('error');
        }
      })
      .catch(() => {
        setError('Unable to verify payment right now.');
        setStatus('error');
      });
  }, [params]);

  return (
    <div className="wrap app-center">
      <div className="app-auth-card">
        <span className="app-eyebrow" style={{ justifyContent: 'center' }}>
          Checkout
        </span>
        {status === 'verifying' && (
          <>
            <h1 className="app-title" style={{ fontSize: '1.9rem' }}>Verifying payment…</h1>
            <p className="app-subtitle" style={{ marginTop: 10 }}>
              Confirming your subscription securely with our backend.
            </p>
          </>
        )}
        {status === 'ok' && (
          <>
            <h1 className="app-title" style={{ fontSize: '1.9rem' }}>You&apos;re <em>all set!</em></h1>
            <p className="app-subtitle" style={{ margin: '10px auto 22px' }}>
              Your plan is active with full 30% AI budget-cap protection.
            </p>
            <Link className="button primary" href="/dashboard?refresh=true">
              Open Dashboard
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <h1 className="app-title" style={{ fontSize: '1.9rem' }}>Verification <em>pending</em></h1>
            <p className="app-subtitle" style={{ margin: '10px auto 22px' }}>{error}</p>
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
      <Suspense fallback={<div className="wrap app-center"><p className="app-subtitle">Loading…</p></div>}>
        <SuccessInner />
      </Suspense>
    </AppShell>
  );
}
