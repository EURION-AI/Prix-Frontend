'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import {
  PLAN_META,
  PRICING,
  UPGRADE_PRICE,
  fetchDetectedRegion,
  getUserRegion,
  type PaidPlan,
  type Region,
} from '@/lib/pricing';
import { useAuth } from '@/components/providers/AuthProvider';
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
    rawPlan === 'starter' || rawPlan === 'pro' || rawPlan === 'pro_plus' || rawPlan === 'team' ? rawPlan : 'pro';
  const isUpgrade = params.get('upgrade') === 'true' && plan === 'pro';
  const returnPath = `/checkout?plan=${encodeURIComponent(plan)}${isUpgrade ? '&upgrade=true' : ''}`;
  const loginRedirectUrl = `/login?message=auth_required_purchase&next=${encodeURIComponent(returnPath)}`;
  const [region, setRegion] = useState<Region>('US');
  const [method, setMethod] = useState<'razorpay' | 'paypal'>('razorpay');
  const [authChecked, setAuthChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    try {
      setPending(Boolean(sessionStorage.getItem('prix.pending')));
    } catch {}
  }, []);
  const [located, setLocated] = useState(false);
  const [provider, setProvider] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    const initial = getUserRegion();
    setRegion(initial);
    setMethod(initial === 'IN' ? 'razorpay' : 'paypal');
    // Lock checkout strictly to the user's Geo-IP detected region (ignore `?region=` URL overrides)
    fetchDetectedRegion(true).then((detected) => {
      if (!active) return;
      setRegion(detected);
      setMethod(detected === 'IN' ? 'razorpay' : 'paypal');
      setLocated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const { refresh } = useAuth();
  useEffect(() => {
    let active = true;
    refresh(true)
      .then((profile) => {
        if (!active) return;
        if (!profile) return router.replace(loginRedirectUrl);
        setProvider(profile.subscriptionProvider);
        // Clear stale retry state automatically when webhook already upgraded the account.
        if (profile.plan && profile.plan !== 'free' && !isUpgrade) {
          try {
            sessionStorage.removeItem('prix.pending');
          } catch {}
          setPending(false);
        }
        setAuthChecked(true);
      })
      .catch(() => {
        if (active) setError('Cannot load your profile. Reload to retry.');
      });
    return () => {
      active = false;
    };
  }, [refresh, router, loginRedirectUrl]);

  useEffect(() => {
    if (isUpgrade && (provider === 'paypal' || provider === 'razorpay')) setMethod(provider);
  }, [isUpgrade, provider, located]);
  if (!authChecked || !located) {
    return (
      <div className="wrap" style={{ maxWidth: 880 }} aria-busy={!error}>
        {error ? (
          <div className="app-card">
            <div className="app-banner app-banner-warn" style={{ marginBottom: 14 }}>
              <span>{error}</span>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="button dark small"
                onClick={() => {
                  setError(null);
                  refresh(true)
                    .then((profile) => {
                      if (!profile) return router.replace(loginRedirectUrl);
                      setProvider(profile.subscriptionProvider);
                      setAuthChecked(true);
                    })
                    .catch(() => setError('Cannot load your profile. Reload to retry.'));
                }}
              >
                Retry
              </button>
              <Link className="button outline small" href={loginRedirectUrl}>
                Sign in with GitHub
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 28 }}>
              <span className="app-skeleton" style={{ width: 180, height: 14, marginBottom: 12 }} />
              <span className="app-skeleton" style={{ width: 320, height: 40, marginBottom: 10 }} />
              <span className="app-skeleton" style={{ width: 240, height: 16 }} />
            </div>
            <div className="app-grid app-grid-2">
              <div className="app-card">
                <span className="app-skeleton" style={{ width: 120, height: 12, marginBottom: 14 }} />
                <span className="app-skeleton" style={{ width: 140, height: 38, marginBottom: 16 }} />
                <span className="app-skeleton" style={{ width: '90%', height: 14, marginBottom: 10 }} />
                <span className="app-skeleton" style={{ width: '75%', height: 14, marginBottom: 10 }} />
                <span className="app-skeleton" style={{ width: '82%', height: 14 }} />
              </div>
              <div className="app-card">
                <span className="app-skeleton" style={{ width: 140, height: 12, marginBottom: 16 }} />
                <span className="app-skeleton" style={{ width: '100%', height: 44, marginBottom: 10 }} />
                <span className="app-skeleton" style={{ width: '100%', height: 44, marginBottom: 20 }} />
                <span className="app-skeleton" style={{ width: '100%', height: 46 }} />
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  const meta = PLAN_META[plan];
  const priceInfo = PRICING[region][plan];
  const displayPrice = isUpgrade ? UPGRADE_PRICE[region] : priceInfo.display;

  const retryPayment = async () => {
    setBusy(true);
    try {
      const saved = JSON.parse(sessionStorage.getItem('prix.pending') || 'null');
      if (
        !saved ||
        !['/api/razorpay/verify-payment', '/api/razorpay/verify-upgrade'].includes(saved.verifyEndpoint)
      )
        throw new Error();
      const res = await fetch(saved.verifyEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...saved.resp, plan: saved.plan, region: saved.region }),
      });
      if (res.status === 401) {
        router.push(loginRedirectUrl);
        return;
      }
      const vData = await res.json().catch(() => ({}));
      if (!res.ok || !vData?.success) {
        const updated = await refresh(true).catch(() => null);
        if (updated && updated.plan && updated.plan !== 'free' && !isUpgrade) {
          sessionStorage.removeItem('prix.pending');
          setPending(false);
          router.push('/dashboard?refresh=true');
          return;
        }
        throw new Error();
      }
      await refresh(true);
      sessionStorage.removeItem('prix.pending');
      setPending(false);
      router.push('/dashboard?refresh=true');
    } catch {
      setError('Could not confirm the last payment. Check Billing before paying again.');
    } finally {
      setBusy(false);
    }
  };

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
        body: JSON.stringify({ plan, region, provider: method }),
      });
      if (res.status === 401) {
        router.push(loginRedirectUrl);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to start checkout.');
        setBusy(false);
        return;
      }

      if (isUpgrade && data.provider !== 'razorpay') throw new Error();
      const rzp = new window.Razorpay({
        key: data.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        subscription_id: data.subscriptionId,
        order_id: data.orderId,
        name: 'PRIX AI Auditor',
        description: isUpgrade ? 'One-time Starter → Pro Upgrade' : `${meta.name} Plan`,
        theme: { color: '#d4f244' },
        handler: async (resp: Record<string, string>) => {
          const verifyEndpoint = isUpgrade ? '/api/razorpay/verify-upgrade' : '/api/razorpay/verify-payment';
          try {
            try {
              sessionStorage.setItem('prix.pending', JSON.stringify({ verifyEndpoint, resp, plan, region }));
              setPending(true);
            } catch {}
            const verify = await fetch(verifyEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ ...resp, plan, region }),
            });
            const vData = await verify.json().catch(() => ({}));
            if (verify.ok && vData?.success) {
              try {
                sessionStorage.removeItem('prix.pending');
              } catch {}
              setPending(false);
              await refresh(true);
              router.push('/dashboard?refresh=true');
            } else {
              // Fall back to profile refresh in case the webhook already activated the plan.
              const updated = await refresh(true).catch(() => null);
              if (updated && updated.plan && updated.plan !== 'free' && !isUpgrade) {
                try {
                  sessionStorage.removeItem('prix.pending');
                } catch {}
                setPending(false);
                router.push('/dashboard?refresh=true');
                return;
              }
              setError(vData?.error || 'Payment verification failed.');
              setBusy(false);
            }
          } catch {
            setError('Payment confirmation interrupted. Check Billing before retrying.');
          } finally {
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
        body: JSON.stringify({ plan, region, provider: method }),
      });
      if (res.status === 401) {
        router.push(loginRedirectUrl);
        return;
      }
      const data = await res.json();
      if (!res.ok || !data?.approvalUrl || (isUpgrade && data.provider !== 'paypal')) {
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
            {isUpgrade ? (
              <>
                Upgrade to <em>Pro</em>
              </>
            ) : (
              <>
                Subscribe to <em>{meta.name}</em>
              </>
            )}
          </h1>
          <p className="app-subtitle">{meta.tagline}</p>
        </div>
        <Link className="button outline small" href="/pricing">
          ← Change plan
        </Link>
      </div>
      {isUpgrade && provider === 'paypal' && region === 'IN' && (
        <p>PayPal upgrades are unavailable in this region. Manage your current subscription in Billing.</p>
      )}
      {pending && (
        <button className="button outline" disabled={busy} onClick={retryPayment}>
          Retry last Razorpay confirmation
        </button>
      )}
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
            {isUpgrade
              ? 'One-time Pro access until the current period ends. Your subscription renews as Starter.'
              : 'Monthly recurring subscription'}
          </p>
          <ul style={{ paddingLeft: 18, color: 'var(--soft)', lineHeight: 1.9, fontSize: 14 }}>
            <li>
              {plan === 'starter'
                ? 'Public repository reviews and fixes'
                : 'Public and private repository reviews'}
            </li>
            <li>{meta.prsCovered}</li>
            <li>Pause, resume, or cancel anytime</li>
            <li>Server-side signature &amp; plan verification</li>
          </ul>
        </div>

        <div className="app-card">
          <div className="app-stat-label" style={{ marginBottom: 14 }}>
            Payment Method
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            <button
              type="button"
              className={`button ${method === 'razorpay' ? 'primary' : 'outline'}`}
              style={{ justifyContent: 'space-between' }}
              disabled={busy || (isUpgrade && provider !== 'razorpay')}
              onClick={() => setMethod('razorpay')}
            >
              <span>Razorpay (UPI / Cards / Netbanking)</span>
              <span>~2.4%</span>
            </button>
            <button
              type="button"
              className={`button ${method === 'paypal' ? 'primary' : 'outline'}`}
              style={{ justifyContent: 'space-between', opacity: region === 'IN' ? 0.5 : 1 }}
              disabled={busy || region === 'IN' || (isUpgrade && provider !== 'paypal')}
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
            disabled={busy || (isUpgrade && (provider !== method || (provider === 'paypal' && region === 'IN')))}
            onClick={method === 'razorpay' ? startRazorpay : startPayPal}
          >
            {busy
              ? 'Opening secure checkout…'
              : `Pay ${displayPrice} with ${method === 'razorpay' ? 'Razorpay' : 'PayPal'}`}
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
      <Suspense
        fallback={
          <div className="wrap">
            <p className="app-subtitle">Loading checkout…</p>
          </div>
        }
      >
        <CheckoutInner />
      </Suspense>
    </AppShell>
  );
}
