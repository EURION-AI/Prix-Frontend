'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { PLAN_META, PRICING, UPGRADE_PRICE, getUserRegion, type PaidPlan, type PlanTier, type Region } from '@/lib/pricing';

interface UserBilling {
  plan: PlanTier;
  subscriptionId: string | null;
  subscriptionProvider: string | null;
  planExpiresAt: string | null;
}

export default function BillingSettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserBilling | null>(null);
  const [region, setRegion] = useState<Region>('US');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/auth/user', { credentials: 'include' });
    if (!res.ok) {
      router.replace('/login');
      return;
    }
    const data = await res.json();
    if (!data?.authenticated || !data.user) {
      router.replace('/login');
      return;
    }
    setUser(data.user);
  }, [router]);

  useEffect(() => {
    setRegion(getUserRegion());
    load().catch(() => router.replace('/login'));
  }, [load, router]);

  const cancelSubscription = async () => {
    if (!user?.subscriptionProvider) return;
    const provider = user.subscriptionProvider;
    const endpoint =
      provider === 'razorpay' ? '/api/razorpay/cancel-subscription' : '/api/paypal/cancel-subscription';
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(endpoint, { method: 'POST', credentials: 'include' });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ kind: 'warn', text: data?.error || 'Could not cancel subscription.' });
        return;
      }
      setNotice({ kind: 'ok', text: 'Subscription cancelled. Your access continues until the current cycle ends.' });
      await load();
    } catch {
      setNotice({ kind: 'warn', text: 'Network error while cancelling.' });
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <AppShell>
        <div className="wrap"><p className="app-subtitle">Loading billing…</p></div>
      </AppShell>
    );
  }

  const meta = PLAN_META[user.plan] || PLAN_META.free;
  const r = PRICING[region];

  return (
    <AppShell>
      <div className="wrap">
        <div className="app-head">
          <div>
            <span className="app-eyebrow">Settings</span>
            <h1 className="app-title">Billing &amp; <em>Plans</em></h1>
          </div>
          <nav className="app-subnav" aria-label="Dashboard sections">
            <Link href="/dashboard">Repositories</Link>
            <Link href="/dashboard/profile">Profile</Link>
            <Link href="/dashboard/settings/billing" aria-current="page">Billing</Link>
            <Link href="/affiliate">Affiliate</Link>
          </nav>
        </div>

        {notice && (
          <div className={`app-banner ${notice.kind === 'warn' ? 'app-banner-warn' : 'app-banner-ok'}`}>
            <span>{notice.text}</span>
          </div>
        )}

        <div className="app-card app-card-accent" style={{ marginBottom: 24 }}>
          <div className="app-stat-label">Active Subscription</div>
          <div className="app-stat-value" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>{meta.name}</span>
            <span className="app-badge app-badge-volt">{meta.capUsd}</span>
          </div>
          <p className="app-stat-meta">
            {meta.prsCovered} · {user.subscriptionProvider ? `Billed via ${user.subscriptionProvider}` : 'No recurring charge'}
            {user.planExpiresAt ? ` · Cycle ends ${new Date(user.planExpiresAt).toLocaleDateString()}` : ''}
          </p>

          {(user.subscriptionProvider === 'paypal' || user.subscriptionProvider === 'razorpay') && (
            <div style={{ marginTop: 18 }}>
              <button
                type="button"
                className="button outline small"
                disabled={busy}
                onClick={cancelSubscription}
              >
                {busy ? 'Cancelling…' : `Cancel ${user.subscriptionProvider} subscription`}
              </button>
            </div>
          )}
        </div>

        {user.plan === 'starter' && (
          <div className="app-banner">
            <div>
              <strong>One-time Starter → Pro Upgrade ({UPGRADE_PRICE[region]})</strong>
              <div style={{ fontSize: 13, color: 'var(--soft)' }}>
                Double your AI budget cap from $0.90 to $1.80 and unlock private repositories.
              </div>
            </div>
            <Link className="button primary small" href={`/checkout?plan=pro&upgrade=true&region=${region}`}>
              Upgrade to Pro
            </Link>
          </div>
        )}

        <div className="app-grid app-grid-2">
          {(['starter', 'pro', 'pro_plus', 'team'] as PaidPlan[]).map((p) => {
            const pMeta = PLAN_META[p];
            const isCurrent = user.plan === p;
            return (
              <div key={p} className="app-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '1.15rem', color: 'var(--ink)' }}>{pMeta.name}</strong>
                  <span className="app-badge">{pMeta.capUsd}</span>
                </div>
                <div className="app-stat-value">{r[p].display}<span style={{ fontSize: 14, color: 'var(--muted)' }}>/mo</span></div>
                <p className="app-stat-meta" style={{ marginBottom: 16 }}>{pMeta.prsCovered} · {pMeta.tagline}</p>
                {isCurrent ? (
                  <span className="app-badge app-badge-green">Current plan</span>
                ) : (
                  <Link className="button dark small" href={`/checkout?plan=${p}&region=${region}`}>
                    Switch to {pMeta.name}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
