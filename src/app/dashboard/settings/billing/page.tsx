'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import {
  PLAN_META,
  PLAN_RANK,
  PRICING,
  fetchDetectedRegion,
  getUpgradePriceInfo,
  getUserRegion,
  isValidUpgradePair,
  type PaidPlan,
  type Region,
} from '@/lib/pricing';

import {useAuth,type AuthUser} from '@/components/providers/AuthProvider';
type UserBilling=AuthUser;
type SubscriptionStatus=AuthUser['subscriptionStatus'];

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
  const [busyAction, setBusyAction] = useState<'pause' | 'resume' | 'cancel' | 'retry-switch' | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const {refresh}=useAuth();
  const load=useCallback(async()=>{
    const current=await refresh(true);
    if(!current) return router.replace('/login?next=%2Fdashboard%2Fsettings%2Fbilling');
    setUser(current);
  },[refresh,router]);

  useEffect(() => {
    let active = true;
    setRegion(getUserRegion());
    fetchDetectedRegion().then((detected) => {
      if (active) setRegion(detected);
    });
    load().catch(()=>setNotice({kind:'warn',text:'Unable to load billing. Reload to retry.'}));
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
      if (res.status === 401) {
        router.replace('/login?next=%2Fdashboard%2Fsettings%2Fbilling');
        return;
      }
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

  const retryRenewalSwitch = async () => {
    if (busyAction) return;
    setBusyAction('retry-switch');
    setNotice(null);
    try {
      const res = await fetch('/api/subscription/retry-renewal-switch', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ kind: 'warn', text: data?.error || 'Could not schedule renewal switch.' });
        return;
      }
      const st = data?.renewalSwitch?.status;
      setNotice({
        kind: st === 'scheduled' ? 'ok' : 'warn',
        text:
          st === 'scheduled'
            ? 'Next billing cycle updated to your upgraded plan (single full charge on renewal).'
            : st === 'approval_required'
              ? 'Please approve your upgraded renewal plan on PayPal using the button below.'
              : st === 'manual_required'
                ? 'Automatic mandate edits are unsupported for this payment method. Your old plan ends at cycle end so you are never double-charged.'
                : 'Renewal switch is still pending. Please retry shortly.',
      });
      await load();
    } catch {
      setNotice({ kind: 'warn', text: 'Network error while updating renewal plan.' });
    } finally {
      setBusyAction(null);
    }
  };

  if (!user) {
    return (
      <AppShell ambient="dashboard">
        <div className="wrap" aria-busy={!notice}>
          {notice ? (
            <div className="app-card">
              <div className="app-banner app-banner-warn" style={{ marginBottom: 14 }}>
                <span>{notice.text}</span>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="button dark small"
                  onClick={() => {
                    setNotice(null);
                    load().catch(() => setNotice({ kind: 'warn', text: 'Unable to load billing. Reload to retry.' }));
                  }}
                >
                  Retry
                </button>
                <Link className="button outline small" href="/login?next=%2Fdashboard%2Fsettings%2Fbilling">
                  Sign in with GitHub
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 28 }}>
                <span className="app-skeleton" style={{ width: 90, height: 14, marginBottom: 10 }} />
                <span className="app-skeleton" style={{ width: 240, height: 40 }} />
              </div>
              <div className="app-card" style={{ marginBottom: 24 }}>
                <span className="app-skeleton" style={{ width: 140, height: 12, marginBottom: 12 }} />
                <span className="app-skeleton" style={{ width: 180, height: 34, marginBottom: 10 }} />
                <span className="app-skeleton" style={{ width: 260, height: 14 }} />
              </div>
              <div className="app-grid app-grid-2">
                <div className="app-card">
                  <span className="app-skeleton" style={{ width: 100, height: 18, marginBottom: 12 }} />
                  <span className="app-skeleton" style={{ width: 120, height: 32, marginBottom: 12 }} />
                  <span className="app-skeleton" style={{ width: 140, height: 34 }} />
                </div>
                <div className="app-card">
                  <span className="app-skeleton" style={{ width: 100, height: 18, marginBottom: 12 }} />
                  <span className="app-skeleton" style={{ width: 120, height: 32, marginBottom: 12 }} />
                  <span className="app-skeleton" style={{ width: 140, height: 34 }} />
                </div>
              </div>
            </>
          )}
        </div>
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
  const isBlockingSub=(Boolean(user.subscriptionId)&&['pending','active','paused','past_due'].includes(status))||Boolean(user.planExpiresAt&&isPeriodActive);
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
    <AppShell ambient="dashboard">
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

        {user.renewalSwitchStatus === 'scheduled' && user.renewalSwitchPlan && (
          <div className="app-banner app-banner-ok" style={{ marginBottom: 16 }}>
            <span>
              Next cycle automatically renews as <strong>{PLAN_META[user.renewalSwitchPlan].name}</strong> (one single charge of{' '}
              <strong>{r[user.renewalSwitchPlan as PaidPlan]?.display}</strong>
              {expiresLabel ? ` on ${expiresLabel}` : ''} — never double-charged).
            </span>
          </div>
        )}

        {user.renewalSwitchStatus === 'approval_required' && user.renewalSwitchPlan && user.renewalApprovalUrl && (
          <div className="app-banner app-banner-warn" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
              <span>
                You&apos;re upgraded to <strong>{PLAN_META[user.renewalSwitchPlan].name}</strong> for this cycle. Approve your updated{' '}
                {PLAN_META[user.renewalSwitchPlan].name} renewal on PayPal so next month bills once at the full plan price.
              </span>
              <a className="button primary small" href={user.renewalApprovalUrl} target="_blank" rel="noopener noreferrer">
                Approve {PLAN_META[user.renewalSwitchPlan].name} on PayPal
              </a>
            </div>
          </div>
        )}

        {user.renewalSwitchStatus === 'pending_retry' && user.renewalSwitchPlan && (
          <div className="app-banner app-banner-warn" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, width: '100%' }}>
              <span>
                Your <strong>{PLAN_META[user.renewalSwitchPlan].name}</strong> upgrade is active now, and we&apos;re waiting to confirm next cycle&apos;s billing switch.
              </span>
              <button
                type="button"
                className="button primary small"
                disabled={busyAction !== null}
                onClick={retryRenewalSwitch}
              >
                {busyAction === 'retry-switch' ? 'Updating…' : 'Retry renewal switch'}
              </button>
            </div>
          </div>
        )}

        {user.renewalSwitchStatus === 'manual_required' && user.renewalSwitchPlan && (
          <div className="app-banner app-banner-warn" style={{ marginBottom: 16 }}>
            <span>
              You&apos;re upgraded to <strong>{PLAN_META[user.renewalSwitchPlan].name}</strong> for this cycle. Because{' '}
              {user.renewalSwitchError === 'upi_mandate_fixed_amount'
                ? 'UPI Autopay mandates have a fixed authorized amount'
                : 'this subscription cannot be revised in-place'}
              , your old recurring mandate is set to end{expiresLabel ? ` on ${expiresLabel}` : ''} so you will{' '}
              <strong>never</strong> be double-charged. Re-authorize <strong>{PLAN_META[user.renewalSwitchPlan].name}</strong> after this cycle ends to continue automatically.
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
            {hasManagedProvider ? `Billed via ${provider}` : 'No recurring charge'}
            {user.renewalPlan && user.renewalPlan!==user.plan && status==='active' && <> · Next plan {PLAN_META[user.renewalPlan].name}</>}
            {expiresLabel ? ` · ${user.cancelAtPeriodEnd || status==='paused'||provider==='reward'||status === 'cancelled' || status === 'halted' ? 'Access ends' : 'Renews'} ${expiresLabel}` : ''}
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
              Your subscription ends on {expiresLabel}. You can subscribe again when the paid period ends.
            </p>
          )}
        </div>

        {hasManagedProvider && status === 'active' && isPeriodActive && user.plan !== 'team' && (
          <div className="app-banner">
            <div>
              <strong>Mid-cycle upgrades available</strong>
              <div style={{ fontSize: 13, color: 'var(--soft)' }}>
                Upgrade to any higher tier below by paying only the difference today. Next cycle bills{' '}
                <strong>once</strong> for the full upgraded plan total (never charged twice).
              </div>
            </div>
          </div>
        )}

        <div className="app-grid app-grid-2">
          {(['starter', 'pro', 'pro_plus', 'team'] as PaidPlan[]).map((p) => {
            const pMeta = PLAN_META[p];
            const isCurrent = user.plan === p && !user.cancelAtPeriodEnd && status !== 'cancelled' && status !== 'expired';
            const canUpgrade =
              hasManagedProvider && status === 'active' && isPeriodActive && isValidUpgradePair(user.plan, p);
            const upgradeInfo = canUpgrade ? getUpgradePriceInfo(user.plan, p, region) : null;
            const isLowerTier = isBlockingSub && PLAN_RANK[p] < PLAN_RANK[user.plan];
            return (
              <div key={p} className="app-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '1.15rem', color: 'var(--ink)' }}>{pMeta.name}</strong>
                  {canUpgrade && upgradeInfo && (
                    <span className="app-badge app-badge-volt">+{upgradeInfo.display} now</span>
                  )}
                </div>
                <div className="app-stat-value">{r[p].display}<span style={{ fontSize: 14, color: 'var(--muted)' }}>/mo</span></div>
                <p className="app-stat-meta" style={{ marginBottom: 16 }}>{pMeta.tagline}</p>
                {isCurrent ? (
                  <span className="app-badge app-badge-green">Current plan</span>
                ) : canUpgrade && upgradeInfo ? (
                  provider === 'paypal' && region === 'IN' ? (
                    <span className="app-badge" title="PayPal upgrades are unavailable in India">
                      PayPal unavailable in IN
                    </span>
                  ) : (
                    <Link className="button primary small" href={`/checkout?plan=${p}&upgrade=true`}>
                      Upgrade to {pMeta.name} · {upgradeInfo.display}
                    </Link>
                  )
                ) : isBlockingSub ? (
                  <span className="app-badge" title="Cancel your current subscription first to prevent double billing">
                    {user.cancelAtPeriodEnd
                      ? 'Available after this period'
                      : isLowerTier
                        ? 'Cancel current plan to downgrade'
                        : 'Cancel current plan to switch'}
                  </span>
                ) : (
                  <Link className="button dark small" href={`/checkout?plan=${p}`}>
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
