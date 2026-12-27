'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { DotMatrixPrice } from '@/components/ui/DotMatrixPrice';
import { PLAN_META, PRICING, fetchDetectedRegion, getUserRegion, type PaidPlan, type Region } from '@/lib/pricing';
import { useAuth } from '@/components/providers/AuthProvider';

interface DisplayTier {
  id: 'free' | PaidPlan;
  name: string;
  priceDisplay: string;
  topPill: string;
  capPill: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  featured?: boolean;
  listHead: string;
  features: ReactNode[];
}

function BoltIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13 2 4.5 13.5H11L10 22l9.5-11.5H13Z" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function PriceCard({
  tier,
  wide = false,
}: {
  tier: DisplayTier;
  wide?: boolean;
}) {
  return (
    <article
      className={`price-card${tier.featured ? ' featured' : ''}${wide ? ' price-card-wide' : ''}`}
    >
      <div className="price-card-top">
        <span className="price-tier">{tier.name}</span>
        {tier.featured ? (
          <span className="price-popular-badge">
            <BoltIcon />
            Popular
          </span>
        ) : (
          <span className="price-sub-pill">{tier.topPill}</span>
        )}
      </div>

      <div className="price-card-body">
        <div className="price-card-main">
          <div className="price-amount-block">
            <div className="price-amount">
              <DotMatrixPrice value={tier.priceDisplay} />
              <span className="price-unit">/mo</span>
            </div>
            <span className="price-cap">{tier.capPill}</span>
          </div>

          <p className="price-desc">{tier.description}</p>

          <Link className="price-cta" href={tier.ctaHref}>
            <span>{tier.ctaLabel}</span>
            {tier.featured && <ArrowRightIcon />}
          </Link>
        </div>

        <div className="price-card-list">
          <p className="price-list-head">{tier.listHead}</p>

          <ul className="price-features">
            {tier.features.map((feat, idx) => (
              <li key={`${tier.id}-${idx}`}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="m8.2 12.2 2.5 2.5 5.2-5.2" />
                </svg>
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

type PlanGroup = 'free' | 'pro' | 'team';

const PLAN_GROUPS: { id: PlanGroup; label: string }[] = [
  { id: 'free', label: 'Free' },
  { id: 'pro', label: 'Pro' },
  { id: 'team', label: 'Team' },
];

export function PricingSection({ standalone = false }: { standalone?: boolean }) {
  const [planGroup, setPlanGroup] = useState<PlanGroup>('pro');
  const [region, setRegion] = useState<Region>('US');
  const { user, authenticated } = useAuth();

  useEffect(() => {
    let active = true;
    setRegion(getUserRegion());
    fetchDetectedRegion().then((detected) => {
      if (active) setRegion(detected);
    });
    return () => {
      active = false;
    };
  }, []);

  const r = PRICING[region];
  const freeSymbol = r.starter.symbol;
  const activePlan = authenticated && user ? user.plan : null;
  const hasBlockingSub = Boolean(
    authenticated &&
      user?.subscriptionId &&
      ['pending', 'active', 'paused', 'past_due'].includes(user.subscriptionStatus)
  );

  const ctaForPaid = (plan: PaidPlan, defaultLabel: string) => {
    if (activePlan === plan) {
      return { ctaLabel: 'Current plan · Manage', ctaHref: '/dashboard/settings/billing' };
    }
    if (hasBlockingSub) {
      return { ctaLabel: 'Manage in Billing', ctaHref: '/dashboard/settings/billing' };
    }
    return { ctaLabel: defaultLabel, ctaHref: `/checkout?plan=${plan}&region=${region}` };
  };

  const tiers: DisplayTier[] = [
    {
      id: 'free',
      name: PLAN_META.free.name,
      priceDisplay: `${freeSymbol}0`,
      topPill: activePlan === 'free' ? 'Current plan' : 'Standard queue',
      capPill: 'Public only',
      description: 'Try PRIX on open-source repos with zero card needed.',
      ctaLabel: activePlan === 'free' ? 'Open Dashboard' : activePlan ? 'Manage in Billing' : 'Start free',
      ctaHref: activePlan === 'free' ? '/dashboard' : activePlan ? '/dashboard/settings/billing' : '/login',
      listHead: 'Includes:',
      features: [
        <>Up to 5 public repos</>,
        <>Standard queue (<code>longer waits</code>)</>,
        <>Basic PR review summaries</>,
        <>5 reviews/day, 15/month, 3 fixes and 3 plans/month</>,
        <>No credit card required</>,
      ],
    },
    {
      id: 'starter',
      name: PLAN_META.starter.name,
      priceDisplay: r.starter.display,
      topPill: activePlan === 'starter' ? 'Current plan' : 'Fast queue',
      capPill: '1× Capacity',
      description: 'Skip the free wait line and ship public code daily.',
      ...ctaForPaid('starter', 'Choose Starter'),
      listHead: 'Everything in Free, and:',
      features: [
        <>Unlimited public repos</>,
        <>Faster review lane</>,
        <>Full inline reviews &amp; auto-fixes</>,
        <>400 reviews and fixes plus 50 plans per month</>,
      ],
    },
    {
      id: 'pro',
      name: PLAN_META.pro.name,
      priceDisplay: r.pro.display,
      topPill: activePlan === 'pro' ? 'Current plan' : 'Full agentic',
      capPill: '2× Capacity',
      description: 'For developers & small teams shipping private repos.',
      ...ctaForPaid('pro', 'Choose Pro'),
      listHead: 'Everything in Starter, and:',
      features: [
        <><strong>Private repos unlocked</strong></>,
        <>3 parallel specialist agents</>,
        <>Deep tool loop + <code>Judge</code></>,
        <>Priority queue, zero cold waits</>,
        <>1,000 operations per month</>,
      ],
    },
    {
      id: 'pro_plus',
      name: PLAN_META.pro_plus.name,
      priceDisplay: r.pro_plus.display,
      topPill: activePlan === 'pro_plus' ? 'Current plan' : 'Popular',
      capPill: '3× Capacity',
      description: 'Built for heavy shippers running daily autofixes.',
      ...ctaForPaid('pro_plus', 'Choose Pro+'),
      featured: true,
      listHead: 'Everything in Pro, and:',
      features: [
        <>1,500 operations per month</>,
        <>Heavy autofix &amp; planning room</>,
        <>Deeper agentic reviews on big PRs</>,
        <>Priority burst queue</>,
      ],
    },
    {
      id: 'team',
      name: PLAN_META.team.name,
      priceDisplay: r.team.display,
      topPill: activePlan === 'team' ? 'Current plan' : 'Teams',
      capPill: '6× Capacity',
      description: 'High-headroom reviews for fast-moving product teams.',
      ...ctaForPaid('team', 'Choose Team'),
      listHead: 'Everything in Pro+, and:',
      features: [
        <>3,000 operations per month across personal repositories</>,
        <>Highest-priority review queue</>,
        <>Priority email &amp; billing help</>,
      ],
    },
  ];

  const freeTier = tiers[0];
  const proTiers = [tiers[1], tiers[2], tiers[3]];    // Starter, Pro, Pro+ (featured)
  const teamTier = tiers[4];

  return (
    <section
      id="pricing"
      className={`pricing-section${standalone ? ' pricing-standalone' : ''}`}
      aria-labelledby="pricing-heading"
    >
      {!standalone && <div className="passage pricing-cut" aria-hidden="true" />}
      <div className="wrap pricing-inner">
        <div className="pricing-head">
          <h2 id="pricing-heading" className="pricing-title">
            Find the <span className="pricing-plan-mark">plan</span> that works for you.
          </h2>
        </div>

        <div className="pricing-controls-row">
          <div className="pricing-group-tabs" role="tablist" aria-label="Plan category">
            {PLAN_GROUPS.map((group) => (
              <button
                key={group.id}
                id={`pricing-tab-${group.id}`}
                type="button"
                role="tab"
                aria-selected={planGroup === group.id}
                aria-controls={`pricing-panel-${group.id}`}
                onClick={() => setPlanGroup(group.id)}
              >
                {group.label}
              </button>
            ))}
          </div>

          <div className="pricing-toggle" role="group" aria-label="Currency region">
            {(['US', 'IN', 'GB', 'EU'] as Region[]).map((reg) => (
              <button
                key={reg}
                type="button"
                aria-pressed={region === reg}
                onClick={() => setRegion(reg)}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>

        {planGroup === 'pro' && (
          <div
            id="pricing-panel-pro"
            role="tabpanel"
            aria-labelledby="pricing-tab-pro"
            className="pricing-grid-pro"
          >
            {proTiers.map((tier) => (
              <PriceCard key={tier.id} tier={tier} />
            ))}
          </div>
        )}

        {planGroup === 'free' && (
          <div
            id="pricing-panel-free"
            role="tabpanel"
            aria-labelledby="pricing-tab-free"
            className="pricing-grid-single"
          >
            <PriceCard tier={freeTier} wide />
          </div>
        )}

        {planGroup === 'team' && (
          <div
            id="pricing-panel-team"
            role="tabpanel"
            aria-labelledby="pricing-tab-team"
            className="pricing-grid-single"
          >
            <PriceCard tier={teamTier} wide />
          </div>
        )}

        <p className="pricing-footnote">
          <span>
            Paid plans automatically switch to lite mode and fallback lanes at peak usage so
            your pull requests are never blocked and you never get surprise bills.
          </span>
          <Link href="/affiliate">Earn Starter or Pro free via referrals →</Link>
        </p>
      </div>
    </section>
  );
}
