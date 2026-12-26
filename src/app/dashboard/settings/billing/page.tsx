'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { PLAN_META, PRICING, UPGRADE_PRICE, fetchDetectedRegion, getUserRegion, type PaidPlan, type PlanTier, type Region } from '@/lib/pricing';

type SubscriptionStatus =
  | 'none'
  | 'pending'
  | 'active'
  | 'paused'
  | 'past_due'
  | 'cancel_at_period_end'
  | 'cancelled'
  | 'halted'
  | 'expired';

interface UserBilling {
  plan: PlanTier;
  subscriptionId: string | null;
  subscriptionProvider: string | null;
  subscriptionStatus?: SubscriptionStatus;
  cancelAtPeriodEnd?: boolean;
  pausedAt?: string | null;
  lastPaymentError?: string | null;
  planExpiresAt: string | null;
}

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  none: 'No subscription',
  pending: 'Pending confirmation',
  active: 'Active',
  paused: 'Paused',
  past_due: 'Payment past due',
  cancel_at_period_end: 'Cancels at period end',
  cancelled: 'Cancelled',
  halted: 'Halted',
  expired: 'Expired',
};

export default function BillingSettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserBilling | null>(null);
  const [region, setRegion] = useState<Region>('US');
  const [busyAction, setBusyAction] = useState<'pause' | 'resume' | 'cancel' | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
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
    let active = true;
    setRegion(getUserRegion());
    fetchDetectedRegion().then((detected) => {
      if (active) setRegion(detected);
    });
    load().catch(() => router.replace('/login'));
    return () => {
      active = false;
    };
  }, [load, router]);

  const runSubscriptionAction = async (action: 'pause' | 'resume' | 'cancel') => {
    if (!user?.subscriptionProvider || busyAction) return;
    const provider = user.subscriptionProvider;
    if (provider !== 'razorpay' && provider !== 'paypal') return;

    const endpoints: Record<typeof provider, Record<typeof action, string>> = {
      razorpay: {
        pause: '/api/razorpay/pause-subscription',
        resume: '/api/razorpay/resume-subscription',
        cancel: '/api/razorpay/cancel-subscription',
      },
      paypal: {
        pause: '/api/paypal/suspend-subscription',
        resume: '/api/paypal/activate-subscription',
        cancel: '/api/paypal/cancel-subscription',
      },
    };

    const successMessages: Record<typeof action, string> = {
      pause: 'Subscription paused. Billing is paused while you keep access for the current cycle.',
      resume: 'Subscription resumed. Automatic renewals are active again.',
      cancel: 'Subscription cancelled. Your access continues until the current cycle ends.',
    };

    setBusyAction(action);
    setConfirmCancel(false);
    setNotice(null);
    try {
      const res = await fetch(endpoints[provider][action], {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: 'warn', text: data?.error || `Could not ${action} subscription.` });
        return;
      }
      setNotice({ kind: 'ok', text: successMessages[action] });
      await load();
    } catch {
      setNotice({ kind: 'warn', text: `Network error while trying to ${action} subscription.` });
    } finally {
      setBusyAction(null);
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
  const provider = user.subscriptionProvider;
  const hasManagedProvider = provider === 'razorpay' || provider === 'paypal';
  const status: SubscriptionStatus = user.subscriptionStatus || (user.subscriptionId ? 'active' : 'none');
  const expiresLabel = user.planExpiresAt ? new Date(user.planExpiresAt).toLocaleDateString() : null;
  const isPeriodActive = !user.planExpiresAt || new Date(user.planExpiresAt).getTime() > Date.now();
  const isBlockingSub = Boolean(user.subscriptionId) && ['active', 'paused', 'past_due'].includes(status) && isPeriodActive;
  const canPause = hasManagedProvider && status === 'active';
  const canResume = hasManagedProvider && status === 'paused';
  const canCancel = hasManagedProvider && ['active', 'paused', 'past_due'].includes(status);

  const badgeClass =
    status === 'active'
      ? 'app-badge app-badge-green'
      : status === 'paused' || status === 'past_due' || status === 'cancel_at_period_end'
        ? 'app-badge app-badge-volt'
        : 'app-badge';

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

        {(status === 'past_due' || user.lastPaymentError) && (
          <div className="app-banner app-banner-warn" style={{ marginBottom: 16 }}>
            <span>
              {status === 'past_due'
                ? 'Your latest renewal payment needs attention. Please check your payment method to avoid interruption.'
                : `Billing notice: ${user.lastPaymentError}`}
            </span>
          </div>
        )}

        <div className="app-card app-card-accent" style={{ marginBottom: 24 }}>
          <div className="app-stat-label">Active Subscription</div>
          <div className="app-stat-value" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span>{meta.name}</span>
            {status !== 'none' && <span className={badgeClass}>{STATUS_LABELS[status]}</span>}
          </div>
          <p className="app-stat-meta">
            {provider ? `Billed via ${provider}` : 'No recurring charge'}
            {expiresLabel ? ` · ${user.cancelAtPeriodEnd || status === 'cancelled' || status === 'halted' ? 'Access ends' : 'Renews'} ${expiresLabel}` : ''}
          </p>

          {hasManagedProvider && (canPause || canResume || canCancel) && (
            <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              {canPause && (
                <button
                  type="button"
                  className="button outline small"
                  disabled={busyAction !== null}
                  onClick={() => runSubscriptionAction('pause')}
                >
                  {busyAction === 'pause' ? 'Pausing…' : 'Pause subscription'}
                </button>
              )}

              {canResume && (
                <button
                  type="button"
                  className="button primary small"
                  disabled={busyAction !== null}
                  onClick={() => runSubscriptionAction('resume')}
                >
                  {busyAction === 'resume' ? 'Resuming…' : 'Resume subscription'}
                </button>
              )}

              {canCancel && !confirmCancel && (
                <button
                  type="button"
                  className="button outline small"
                  disabled={busyAction !== null}
                  onClick={() => setConfirmCancel(true)}
                >
                  Cancel subscription
                </button>
              )}

              {canCancel && confirmCancel && (
                <>
                  <button
                    type="button"
                    className="button dark small"
                    disabled={busyAction !== null}
                    onClick={() => runSubscriptionAction('cancel')}
                  >
                    {busyAction === 'cancel' ? 'Cancelling…' : 'Confirm cancel at period end'}
                  </button>
                  <button
                    type="button"
                    className="button outline small"
                    disabled={busyAction !== null}
                    onClick={() => setConfirmCancel(false)}
                  >
                    Keep plan
                  </button>
                </>
              )}
            </div>
          )}

          {(status === 'cancel_at_period_end' || status === 'cancelled' || status === 'halted') && expiresLabel && (
            <p className="app-stat-meta" style={{ marginTop: 14 }}>
              Your subscription will not renew automatically. You can start a new plan anytime below — any remaining days are preserved.
            </p>
          )}
        </div>

        {user.plan === 'starter' && (
          <div className="app-banner">
            <div>
              <strong>One-time Starter → Pro Upgrade ({UPGRADE_PRICE[region]})</strong>
              <div style={{ fontSize: 13, color: 'var(--soft)' }}>
                Unlock private repositories, priority review queues, and deeper multi-agent analysis.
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
            const isCurrent = user.plan === p && !user.cancelAtPeriodEnd && status !== 'cancelled' && status !== 'expired';
            return (
              <div key={p} className="app-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '1.15rem', color: 'var(--ink)' }}>{pMeta.name}</strong>
                </div>
                <div className="app-stat-value">{r[p].display}<span style={{ fontSize: 14, color: 'var(--muted)' }}>/mo</span></div>
                <p className="app-stat-meta" style={{ marginBottom: 16 }}>{pMeta.tagline}</p>
                {isCurrent ? (
                  <span className="app-badge app-badge-green">Current plan</span>
                ) : isBlockingSub ? (
                  <span className="app-badge" title="Cancel your current subscription first to prevent double billing">
                    Cancel current plan to switch
                  </span>
                ) : (
                  <Link className="button dark small" href={`/checkout?plan=${p}&region=${region}`}>
                    Choose {pMeta.name}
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
