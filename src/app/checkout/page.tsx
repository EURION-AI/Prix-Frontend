'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { PLAN_META, PRICING, UPGRADE_PRICE, fetchDetectedRegion, getUserRegion, type PaidPlan, type Region } from '@/lib/pricing';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CheckoutInner() {
  const router = useRouter();
  const params = useSearchParams();
  const rawPlan = params.get('plan');
  const plan: PaidPlan =
    rawPlan === 'starter' || rawPlan === 'pro' || rawPlan === 'pro_plus' || rawPlan === 'team'
      ? rawPlan
      : 'pro';
  const isUpgrade = params.get('upgrade') === 'true' && plan === 'pro';
  const [region, setRegion] = useState<Region>('US');
  const [method, setMethod] = useState<'razorpay' | 'paypal'>('razorpay');
  const [authChecked, setAuthChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const initial = getUserRegion();
    setRegion(initial);
    setMethod(initial === 'IN' ? 'razorpay' : 'paypal');
    // Lock checkout strictly to the user's Geo-IP detected region (ignore `?region=` URL overrides)
    fetchDetectedRegion().then((detected) => {
      if (!active) return;
      setRegion(detected);
      setMethod(detected === 'IN' ? 'razorpay' : 'paypal');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/user', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) throw new Error('unauth');
        const data = await res.json();
        if (!data?.authenticated || !data.user) throw new Error('unauth');
        if (!cancelled) setAuthChecked(true);
      })
      .catch(() => {
        if (!cancelled) router.replace('/login?message=auth_required_purchase');
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!authChecked) {
    return (
      <div className="wrap" style={{ maxWidth: 880 }}>
        <p className="app-subtitle">Checking your session…</p>
      </div>
    );
  }

  const meta = PLAN_META[plan];
  const priceInfo = PRICING[region][plan];
  const displayPrice = isUpgrade ? UPGRADE_PRICE[region] : priceInfo.display;

  const startRazorpay = async () => {
    setBusy(true);
    setError(null);
    try {
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        setError('Could not load Razorpay checkout SDK.');
        setBusy(false);
        return;
      }

      const endpoint = isUpgrade ? '/api/subscription/upgrade' : '/api/razorpay/checkout';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ plan, region }),
      });
      if (res.status === 401) {
        router.push('/login?message=auth_required_purchase');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to start checkout.');
        setBusy(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        subscription_id: data.subscriptionId,
        order_id: data.orderId,
        name: 'PRIX AI Auditor',
        description: isUpgrade ? 'One-time Starter → Pro Upgrade' : `${meta.name} Plan`,
        theme: { color: '#d4f244' },
        handler: async (resp: Record<string, string>) => {
          const verifyEndpoint = isUpgrade ? '/api/razorpay/verify-upgrade' : '/api/razorpay/verify-payment';
          const verify = await fetch(verifyEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ ...resp, plan, region }),
          });
          if (verify.ok) {
            router.push('/dashboard?refresh=true');
          } else {
            const vData = await verify.json().catch(() => ({}));
            setError(vData?.error || 'Payment verification failed.');
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch {
      setError('Unable to reach payment server.');
      setBusy(false);
    }
  };

  const startPayPal = async () => {
    setBusy(true);
    setError(null);
    try {
      const endpoint = isUpgrade ? '/api/subscription/upgrade' : '/api/paypal/checkout';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ plan, region }),
      });
      if (res.status === 401) {
        router.push('/login?message=auth_required_purchase');
        return;
      }
      const data = await res.json();
      if (!res.ok || !data?.approvalUrl) {
        setError(data?.error || 'Failed to start PayPal checkout.');
        setBusy(false);
        return;
      }
      window.location.href = data.approvalUrl;
    } catch {
      setError('Unable to reach payment server.');
      setBusy(false);
    }
  };

  return (
    <div className="wrap" style={{ maxWidth: 880 }}>
      <div className="app-head">
        <div>
          <span className="app-eyebrow">Secure Server-Verified Checkout</span>
          <h1 className="app-title">
            {isUpgrade ? <>Upgrade to <em>Pro</em></> : <>Subscribe to <em>{meta.name}</em></>}
          </h1>
          <p className="app-subtitle">{meta.tagline}</p>
        </div>
        <Link className="button outline small" href="/pricing">
          ← Change plan
        </Link>
      </div>

      {error && (
        <div className="app-banner app-banner-warn">
          <span>{error}</span>
        </div>
      )}

      <div className="app-grid app-grid-2">
        <div className="app-card app-card-accent">
          <div className="app-stat-label">Order Summary</div>
          <div className="app-stat-value">
            {displayPrice}
            {!isUpgrade && <span style={{ fontSize: 15, color: 'var(--muted)' }}>/month</span>}
          </div>
          <p className="app-stat-meta" style={{ marginBottom: 18 }}>
            {isUpgrade ? 'One-time prorated upgrade' : 'Monthly recurring subscription'}
          </p>
          <ul style={{ paddingLeft: 18, color: 'var(--soft)', lineHeight: 1.9, fontSize: 14 }}>
            <li>Full multi-agent reviews &amp; autofixes</li>
            <li>Smart lite mode at peak usage — never blocked</li>
            <li>Pause, resume, or cancel anytime</li>
            <li>Server-side signature &amp; plan verification</li>
          </ul>
        </div>

        <div className="app-card">
          <div className="app-stat-label" style={{ marginBottom: 14 }}>Payment Method</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            <button
              type="button"
              className={`button ${method === 'razorpay' ? 'primary' : 'outline'}`}
              style={{ justifyContent: 'space-between' }}
              onClick={() => setMethod('razorpay')}
            >
              <span>Razorpay (UPI / Cards / Netbanking)</span>
              <span>~2.4%</span>
            </button>
            <button
              type="button"
              className={`button ${method === 'paypal' ? 'primary' : 'outline'}`}
              style={{ justifyContent: 'space-between', opacity: region === 'IN' ? 0.5 : 1 }}
              disabled={region === 'IN'}
              onClick={() => setMethod('paypal')}
            >
              <span>PayPal {region === 'IN' ? '(Unavailable in IN)' : '(International)'}</span>
              <span>Global</span>
            </button>
          </div>

          <button
            type="button"
            className="button dark"
            style={{ width: '100%', justifyContent: 'center' }}
            disabled={busy}
            onClick={method === 'razorpay' ? startRazorpay : startPayPal}
          >
            {busy ? 'Opening secure checkout…' : `Pay ${displayPrice} with ${method === 'razorpay' ? 'Razorpay' : 'PayPal'}`}
          </button>

          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 14, lineHeight: 1.5 }}>
            All payment secrets stay strictly on our backend API server. Never charged more than your plan price.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="wrap"><p className="app-subtitle">Loading checkout…</p></div>}>
        <CheckoutInner />
      </Suspense>
    </AppShell>
  );
}
