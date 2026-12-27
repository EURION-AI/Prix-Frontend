'use client';

import {useAuth} from '@/components/providers/AuthProvider';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';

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

export default function AffiliatePage() {
  const router = useRouter();
  const { authenticated, loading: authLoading, refresh } = useAuth();
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [copied, setCopied] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const loginUrl = '/login?next=%2Faffiliate';
  const generation = useRef(0);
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
        router.replace(loginUrl);
        return;
      }
      if (!res.ok) throw new Error();
      const data: AffiliateStats = await res.json();
      if (request !== generation.current) return;
      setStats(prev => cursor && prev ? { ...data, referrals: [...prev.referrals, ...data.referrals] } : data);
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (authLoading || !authenticated) {
      generation.current++;
      setLoading(false);
      setLoadError(null);
      return;
    }
    load().catch(() => setLoadError('Unable to load your referrals right now. Please retry.'));
    return () => { generation.current++; };
  }, [authLoading, authenticated, load]);

  const refUrl = stats
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://www.prixai.xyz'}/ref/${stats.affiliateCode}`
    : '';

  const copyLink = async () => {
    if (!refUrl) return;
    try{await navigator.clipboard.writeText(refUrl);}catch{return setNotice({kind:'warn',text:'Copy the link manually.'});}
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const claimReward = async (plan: 'starter' | 'pro') => {
    setClaiming(true);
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
      const data = await res.json();
      if (!res.ok) {
        setNotice({ kind: 'warn', text: data?.error || 'Could not claim reward.' });
      } else {
        setNotice({ kind: 'ok', text: `Reward claimed! Your ${plan.toUpperCase()} tier is now applied.` });
        await Promise.all([load(),refresh(true)]);
      }
    } catch {setNotice({kind:'warn',text:'Check your reward status and retry.'});} finally {
      setClaiming(false);
    }
  };

  if (!stats) {
    if (!authLoading && !authenticated) {
      return (
        <AppShell>
          <div className="wrap" style={{ maxWidth: 820 }}>
            <div className="app-head">
              <div>
                <span className="app-eyebrow">Affiliate Program</span>
                <h1 className="app-title">Earn PRIX <em>Free</em></h1>
                <p className="app-subtitle">
                  Share your referral link and earn 1 free month of Starter or Pro when developers you invite subscribe.
                </p>
              </div>
            </div>

            <div className="app-grid app-grid-2" style={{ marginBottom: 24 }}>
              <div className="app-card">
                <div className="app-stat-label">Starter Reward</div>
                <div className="app-stat-value">2 paid</div>
                <p className="app-stat-meta">Invite 2 paid developers to claim 1 free month of Starter.</p>
              </div>
              <div className="app-card app-card-accent">
                <div className="app-stat-label">Pro Reward</div>
                <div className="app-stat-value">3 paid</div>
                <p className="app-stat-meta">Invite 3 paid developers to claim 1 free month of Pro.</p>
              </div>
            </div>

            <div className="app-card" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
              <div className="app-stat-label">Sign in required</div>
              <p className="app-subtitle" style={{ margin: 0 }}>
                Sign in or create an account with GitHub to get your personal referral link, track signups, and claim rewards. You&apos;ll come right back here.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link className="button dark small" href={loginUrl}>
                  Sign in with GitHub
                </Link>
                <Link className="button outline small" href="/pricing">
                  View plans
                </Link>
              </div>
            </div>
          </div>
        </AppShell>
      );
    }

    if (loadError) {
      return (
        <AppShell>
          <div className="wrap" style={{ maxWidth: 720 }}>
            <div className="app-head">
              <div>
                <span className="app-eyebrow">Affiliate Program</span>
                <h1 className="app-title">Earn PRIX <em>Free</em></h1>
              </div>
            </div>
            <div className="app-card">
              <div className="app-banner app-banner-warn" style={{ marginBottom: 16 }}>
                <span>{loadError}</span>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="button dark small"
                  disabled={loading}
                  onClick={() => load().catch(() => setLoadError('Unable to load your referrals right now. Please retry.'))}
                >
                  {loading ? 'Retrying…' : 'Retry'}
                </button>
                <Link className="button outline small" href={loginUrl}>
                  Sign in again
                </Link>
              </div>
            </div>
          </div>
        </AppShell>
      );
    }

    return (
      <AppShell>
        <div className="wrap" style={{ maxWidth: 820 }} aria-busy="true">
          <div className="app-head">
            <div>
              <span className="app-eyebrow">Affiliate Program</span>
              <h1 className="app-title">Earn PRIX <em>Free</em></h1>
              <p className="app-subtitle">Invite 2 paid developers for Starter or 3 paid developers for Pro.</p>
            </div>
          </div>
          <div className="app-card">
            <p className="app-subtitle" style={{ marginBottom: 0 }}>Loading your referral link and stats…</p>
          </div>
        </div>
      </AppShell>
    );
  }

  const starterReq = stats.tiers?.starter?.requiredReferrals ?? 2;
  const proReq = stats.tiers?.pro?.requiredReferrals ?? 3;
  const starterPct = Math.min(100, (stats.paidReferralCount / starterReq) * 100);
  const proPct = Math.min(100, (stats.paidReferralCount / proReq) * 100);

  return (
    <AppShell>
      <div className="wrap">
        <div className="app-head">
          <div>
            <span className="app-eyebrow">Affiliate Portal</span>
            <h1 className="app-title">Earn PRIX <em>Free</em></h1>
            <p className="app-subtitle">Share your invite link and unlock Starter or Pro rewards automatically.</p>
          </div>
          <nav className="app-subnav" aria-label="Dashboard sections">
            <Link href="/dashboard">Repositories</Link>
            <Link href="/dashboard/profile">Profile</Link>
            <Link href="/dashboard/settings/billing">Billing</Link>
            <Link href="/affiliate" aria-current="page">Affiliate</Link>
          </nav>
        </div>

        {notice && (
          <div className={`app-banner ${notice.kind === 'warn' ? 'app-banner-warn' : 'app-banner-ok'}`}>
            <span>{notice.text}</span>
          </div>
        )}

        <div className="app-card app-card-accent" style={{ marginBottom: 24 }}>
          <div className="app-stat-label" style={{ marginBottom: 10 }}>Your Referral Link</div>
          <div className="app-copy-row">
            <input className="app-input" readOnly value={refUrl} style={{ fontFamily: 'var(--mono)' }} />
            <button type="button" className="button primary small" onClick={copyLink}>
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
        </div>

        <div className="app-grid app-grid-3" style={{ marginBottom: 24 }}>
          <div className="app-card">
            <div className="app-stat-label">Joined</div>
            <div className="app-stat-value">{stats.referralCount}</div>
            <div className="app-stat-meta">Total signups via your link</div>
          </div>
          <div className="app-card">
            <div className="app-stat-label">Paid Conversions</div>
            <div className="app-stat-value">{stats.paidReferralCount}</div>
            <div className="app-stat-meta">Count toward free tier rewards</div>
          </div>
          <div className="app-card">
            <div className="app-stat-label">Reward Status</div>
            <div className="app-stat-value" style={{ fontSize: '1.4rem' }}>
              {stats.rewardClaimed ? 'Claimed' : 'Available'}
            </div>
            <div className="app-stat-meta">
              {stats.queuedPlan ? `QUEUED: ${stats.queuedPlan.toUpperCase()}` : `Current: ${stats.currentPlan.toUpperCase()}`}
            </div>
          </div>
        </div>

        <div className="app-grid app-grid-2" style={{ marginBottom: 24 }}>
          <div className="app-card">
            <div className="app-stat-label">Starter Reward ({stats.paidReferralCount}/{starterReq} paid)</div>
            <div className="app-progress">
              <div className="app-progress-fill" style={{ width: `${starterPct}%` }} />
            </div>
            <button
              type="button"
              className="button dark small"
              style={{ marginTop: 12 }}
              disabled={claiming || stats.rewardClaimed || stats.paidReferralCount < starterReq}
              onClick={() => claimReward('starter')}
            >
              {stats.rewardClaimed ? 'Already claimed' : 'Claim Starter'}
            </button>
          </div>

          <div className="app-card">
            <div className="app-stat-label">Pro Reward ({stats.paidReferralCount}/{proReq} paid)</div>
            <div className="app-progress">
              <div className="app-progress-fill" style={{ width: `${proPct}%` }} />
            </div>
            <button
              type="button"
              className="button primary small"
              style={{ marginTop: 12 }}
              disabled={claiming || stats.rewardClaimed || stats.paidReferralCount < proReq}
              onClick={() => claimReward('pro')}
            >
              {stats.rewardClaimed ? 'Already claimed' : 'Claim Pro'}
            </button>
          </div>
        </div>
        <p className="app-stat-meta" style={{ margin: '-12px 0 24px' }}>
          One-time reward: redeem <strong>1 free month</strong> of Starter at 2 paid referrals, or wait for 3 paid referrals to redeem <strong>1 free month</strong> of Pro.
        </p>

        <div className="app-card">
          <div className="app-stat-label" style={{ marginBottom: 12 }}>Referrals</div>
          {stats.nextCursor && <button disabled={loading} onClick={()=>load(stats.nextCursor!).catch(()=>setNotice({kind:'warn',text:'Retry loading referrals.'}))}>Load older referrals</button>}
          {stats.referrals.length === 0 ? (
            <p className="app-subtitle">No referrals yet. Share your link to start earning!</p>
          ) : (
            <div className="app-repo-list">
              {stats.referrals.map((r, i) => (
                <div key={`${r.referred_username}-${i}`} className="app-repo-row">
                  <div>
                    <div className="app-repo-name">@{r.referred_username}</div>
                    <div className="app-repo-meta">
                      Joined {new Date(r.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <span className={`app-badge ${r.has_purchased ? 'app-badge-green' : ''}`}>
                    {r.has_purchased ? `Paid (${r.purchased_plan || 'pro'})` : 'Signed up'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
