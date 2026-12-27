'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { CommunityPanel } from '@/components/layout/CommunityPanel';
import { useAuth } from '@/components/providers/AuthProvider';
import panel from '@/components/layout/CommunityPanel.module.css';
import styles from './affiliate.module.css';

interface AffiliateStats {
  affiliateCode: string;
  referralCount: number;
  paidReferralCount: number;
  rewardClaimed: boolean;
  currentPlan: string;
  queuedPlan: string | null;
  tiers: {
    starter: { requiredReferrals: number };
    pro: { requiredReferrals: number };
  };
  hasMore: boolean;
  nextCursor: string | null;
  referrals: Array<{
    referred_username: string;
    has_purchased: boolean;
    purchased_plan: string | null;
    created_at: string;
  }>;
}

const rewards = [
  { id: 'starter', name: 'Starter', referrals: 2, icon: 'layers' },
  { id: 'pro', name: 'Pro', referrals: 3, icon: 'orbit' },
] as const;

type RewardPlan = (typeof rewards)[number]['id'];

const loginUrl = '/login?next=%2Faffiliate';

let cachedAffiliate: { githubId: number; stats: AffiliateStats } | null = null;

function RewardIcon({ icon }: { icon: string }) {
  return (
    <span className={styles.icon} aria-hidden="true">
      <svg className="icon"><use href={`#${icon}`} /></svg>
    </span>
  );
}

function PublicRewards() {
  return (
    <ul className={`${styles.rewards} ${styles.publicRewards}`} aria-label="One-time reward options">
      {rewards.map(({ id, name, referrals, icon }) => (
        <li key={id}>
          <RewardIcon icon={icon} />
          <div>
            <strong>{name}</strong>
            <span>One month free</span>
          </div>
          <span className={styles.threshold}>{referrals} paid referrals</span>
        </li>
      ))}
    </ul>
  );
}

export default function AffiliatePage() {
  const router = useRouter();
  const { user, authenticated, loading: authLoading, refresh } = useAuth();
  const userId = user?.githubId ?? null;
  const [stats, setStats] = useState<AffiliateStats | null>(() => (
    userId !== null && cachedAffiliate?.githubId === userId ? cachedAffiliate.stats : null
  ));
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [claiming, setClaiming] = useState<RewardPlan | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const generation = useRef(0);
  const inviteLink = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async (cursor = '') => {
    const request = ++generation.current;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/affiliate/stats' +
        (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''), { credentials: 'include' });
      if (request !== generation.current) return;
      if (res.status === 401) {
        cachedAffiliate = null;
        router.replace(loginUrl);
        return;
      }
      if (!res.ok) throw new Error();
      const data: AffiliateStats = await res.json();
      if (request !== generation.current) return;
      setStats(prev => {
        const next = cursor && prev ? { ...data, referrals: [...prev.referrals, ...data.referrals] } : data;
        if (userId !== null) cachedAffiliate = { githubId: userId, stats: next };
        return next;
      });
    } catch {
      if (request === generation.current) {
        setLoadError(cursor ? 'Could not load older referrals. Please retry.' : 'Unable to load your referrals. Please retry.');
      }
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, [router, userId]);

  useEffect(() => {
    if (authLoading || !authenticated) {
      generation.current++;
      if (!authLoading) cachedAffiliate = null;
      setStats(null);
      setLoading(false);
      setLoadError(null);
      setCopyStatus('idle');
      setNotice(null);
      return;
    }
    if (userId !== null && cachedAffiliate?.githubId === userId) {
      setStats(prev => prev ?? cachedAffiliate!.stats);
    } else {
      cachedAffiliate = null;
      setStats(null);
    }
    void load();
    return () => { generation.current++; };
  }, [authLoading, authenticated, userId, load]);

  useEffect(() => {
    if (copyStatus !== 'copied') return;
    const timeout = setTimeout(() => setCopyStatus('idle'), 1800);
    return () => clearTimeout(timeout);
  }, [copyStatus]);

  const refUrl = stats
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://www.prixai.xyz'}/ref/${stats.affiliateCode}`
    : '';

  const copyLink = async () => {
    if (!refUrl) return;
    try {
      await navigator.clipboard.writeText(refUrl);
      setCopyStatus('copied');
    } catch {
      inviteLink.current?.focus();
      inviteLink.current?.select();
      setCopyStatus('error');
    }
  };

  const claimReward = async (plan: RewardPlan) => {
    setClaiming(plan);
    setNotice(null);
    try {
      const res = await fetch('/api/affiliate/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ plan }),
      });
      if (res.status === 401) {
        router.replace(loginUrl);
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setNotice({ kind: 'warn', text: data?.error || 'Could not claim reward.' });
      } else {
        setStats(prev => prev && { ...prev, rewardClaimed: true });
        setNotice({ kind: 'ok', text: 'Your one-time reward was claimed.' });
        await Promise.all([load(), refresh(true).catch(() => undefined)]);
      }
    } catch {
      setNotice({ kind: 'warn', text: 'Check your reward status and retry.' });
    } finally {
      setClaiming(null);
    }
  };

  if (authLoading) {
    return (
      <AppShell>
        <CommunityPanel
          artwork="affiliate"
          title={(
            <>
              <span className={styles.srOnly}>Referrals</span>
              <span className={`app-skeleton ${styles.skeletonTitle}`} aria-hidden="true" />
            </>
          )}
          intro={(
            <span className={styles.skeletonIntro} aria-hidden="true">
              <span className="app-skeleton" />
              <span className="app-skeleton" />
            </span>
          )}
        >
          <div className={styles.skeletonBody} role="status" aria-label="Loading your referral details">
            <span className={`app-skeleton ${styles.skeletonBox}`} aria-hidden="true" />
            <span className={`app-skeleton ${styles.skeletonInput}`} aria-hidden="true" />
            <span className={`app-skeleton ${styles.skeletonButton}`} aria-hidden="true" />
          </div>
        </CommunityPanel>
      </AppShell>
    );
  }

  if (!authenticated) {
    return (
      <AppShell>
        <CommunityPanel
          artwork="affiliate"
          title={<>Earn a <em>free month.</em></>}
          intro="Share your PRIX referral link with developers. When they subscribe, you can earn one free month of Starter or Pro."
        >
          <PublicRewards />
          <div className={styles.guestActions}>
            <div className={styles.guestLinks}>
              <p>Sign in to get your referral link.</p>
              <Link className={styles.textLink} href="/pricing">
                View plans <span aria-hidden="true">→</span>
              </Link>
            </div>
            <Link className={`${panel.send} ${styles.primaryAction}`} href={loginUrl}>
              Sign in with GitHub
              <svg className="icon brand" aria-hidden="true"><use href="#github" /></svg>
            </Link>
          </div>
        </CommunityPanel>
      </AppShell>
    );
  }

  if (!stats) {
    return (
      <AppShell>
        <CommunityPanel
          artwork="affiliate"
          title={<>Your <em>referrals.</em></>}
          intro="Share your link with other developers. Each paid subscription brings you closer to a free month."
        >
          {loadError ? (
            <div className={styles.guestActions}>
              <p role="alert" className={styles.warning}>{loadError}</p>
              <button
                className={`${panel.send} ${styles.primaryAction}`}
                type="button"
                disabled={loading}
                onClick={() => void load()}
              >
                {loading ? 'Retrying…' : 'Retry'}
              </button>
              <Link className={styles.textLink} href={loginUrl}>Sign in again</Link>
            </div>
          ) : (
            <div className={styles.skeletonBody} role="status" aria-label="Loading your referral details">
              <span className={`app-skeleton ${styles.skeletonBox}`} aria-hidden="true" />
              <span className={`app-skeleton ${styles.skeletonLink}`} aria-hidden="true" />
              <span className={`app-skeleton ${styles.skeletonInput}`} aria-hidden="true" />
              <span className={`app-skeleton ${styles.skeletonButton}`} aria-hidden="true" />
            </div>
          )}
        </CommunityPanel>
      </AppShell>
    );
  }

  const paid = stats.paidReferralCount;
  const plans = rewards.map(plan => ({
    ...plan,
    required: stats.tiers?.[plan.id]?.requiredReferrals ?? plan.referrals,
  }));
  const canClaim = plans.some(plan => paid >= plan.required);
  const status = stats.rewardClaimed ? 'Claimed' : canClaim ? 'Ready to claim' : 'In progress';
  const cursor = stats.nextCursor;
  const copied = copyStatus === 'copied';

  return (
    <AppShell>
      <CommunityPanel
        artwork="affiliate"
        title={<>Your <em>referrals.</em></>}
        intro="Share your link with other developers. Each paid subscription brings you closer to a free month."
      >
        <div className={styles.overview}>
          <dl className={styles.totals}>
            <div><dt>Signups</dt><dd>{stats.referralCount}</dd></div>
            <div><dt>Paid referrals</dt><dd>{paid}</dd></div>
            <div>
              <dt>Reward</dt>
              <dd>{status}</dd>
            </div>
          </dl>
          <a className={styles.textLink} href="#referral-rewards">
            View rewards <span aria-hidden="true">↓</span>
          </a>
        </div>

        <div className={styles.share}>
          <label className={styles.linkLabel}>
            Your referral link
            <input id="invite-link" ref={inviteLink} readOnly value={refUrl} onFocus={event => event.target.select()} />
          </label>
          {copyStatus === 'error' && (
            <p role="alert" className={styles.warning}>Copy the selected link with your device’s copy command.</p>
          )}
          <button className={`${panel.send} ${styles.primaryAction}`} type="button" onClick={copyLink}>
            <span aria-live="polite">
              {copied ? 'Copied!' : 'Copy link'}
            </span>
            <svg className="icon" aria-hidden="true"><use href={copied ? '#tick' : '#copy-icon'} /></svg>
          </button>
        </div>
      </CommunityPanel>

      <div className={styles.details}>
        <section className={styles.card} aria-labelledby="referral-rewards">
          <h2 id="referral-rewards">Your rewards</h2>
          <p className={styles.caption}>
            {stats.rewardClaimed
              ? 'You’ve used your one-time reward.'
              : 'Claim a free month of Starter when you qualify or save your reward for Pro.'}
          </p>
          <ul className={styles.rewards}>
            {plans.map(({ id, name, icon, required }) => (
              <li key={id}>
                <RewardIcon icon={icon} />
                <div>
                  <strong>{name}</strong>
                  <span>{paid} / {required} paid</span>
                  <progress max={required} value={Math.min(paid, required)} aria-label={`${name} reward progress`} />
                </div>
                <button
                  type="button"
                  className={styles.claim}
                  disabled={loading || !!claiming || stats.rewardClaimed || paid < required}
                  onClick={() => void claimReward(id)}
                >
                  {stats.rewardClaimed ? 'Claimed' : claiming === id ? 'Claiming…' : `Claim ${name}`}
                </button>
              </li>
            ))}
          </ul>
          <p className={styles.plan}>
            {stats.queuedPlan ? 'Queued plan' : 'Current plan'} <strong>{(stats.queuedPlan || stats.currentPlan).replaceAll('_', ' ')}</strong>
          </p>
          {notice && (
            <p role={notice.kind === 'warn' ? 'alert' : 'status'} className={notice.kind === 'warn' ? styles.warning : styles.success}>
              {notice.text}
            </p>
          )}
        </section>

        <section className={styles.card} aria-labelledby="referral-history">
          <h2 id="referral-history">Referral history</h2>
          {stats.referrals.length === 0 ? (
            <p className={styles.caption}>When someone signs up with your link, they’ll appear here.</p>
          ) : (
            <ul className={styles.people}>
              {stats.referrals.map((referral, index) => (
                <li key={`${referral.referred_username}-${index}`}>
                  <strong>@{referral.referred_username}</strong>
                  <span>Joined {new Date(referral.created_at).toLocaleDateString()}</span>
                  <span className={referral.has_purchased ? styles.paid : undefined}>
                    {referral.has_purchased ? `Paid (${referral.purchased_plan || 'pro'})` : 'Signed up'}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {cursor && (
            <button type="button" className={styles.more} disabled={loading || !!claiming} onClick={() => void load(cursor)}>
              {loading && !claiming ? 'Loading…' : 'Load older referrals'}
            </button>
          )}
          {loadError && <p role="alert" className={styles.warning}>{loadError}</p>}
        </section>
      </div>

      <div className={styles.navigation}>
        <nav className={`app-subnav ${styles.nav}`} aria-label="Dashboard sections">
          <Link href="/dashboard">Repositories</Link>
          <Link href="/dashboard/profile">Profile</Link>
          <Link href="/dashboard/settings/billing">Billing</Link>
          <Link href="/affiliate" aria-current="page">Affiliate</Link>
        </nav>
      </div>
    </AppShell>
  );
}
