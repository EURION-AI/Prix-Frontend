'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { DotMatrixPrice } from '@/components/ui/DotMatrixPrice';
import { PLAN_META, PRICING, fetchDetectedRegion, getUserRegion, type PaidPlan, type Region } from '@/lib/pricing';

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

export function PricingSection({ standalone = false }: { standalone?: boolean }) {
  const [region, setRegion] = useState<Region>('US');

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

  const tiers: DisplayTier[] = [
    {
      id: 'free',
      name: PLAN_META.free.name,
      priceDisplay: `${freeSymbol}0`,
      topPill: 'Standard queue',
      capPill: 'Public only',
      description: 'Try PRIX on open-source repos with zero card needed.',
      ctaLabel: 'Start free',
      ctaHref: '/login',
      listHead: 'Includes:',
      features: [
        <>Up to 5 public repos</>,
        <>Standard queue (<code>longer waits</code>)</>,
        <>Basic PR review summaries</>,
        <>Limited monthly reviews &amp; fixes</>,
        <>No credit card required</>,
      ],
    },
    {
      id: 'starter',
      name: PLAN_META.starter.name,
      priceDisplay: r.starter.display,
      topPill: 'Fast queue',
      capPill: '1× Capacity',
      description: 'Skip the free wait line and ship public code daily.',
      ctaLabel: 'Choose Starter',
      ctaHref: `/checkout?plan=starter&region=${region}`,
      listHead: 'Everything in Free, and:',
      features: [
        <>Unlimited public repos</>,
        <>Faster review lane</>,
        <>Full inline reviews &amp; auto-fixes</>,
        <>Issue planning unlocked</>,
        <>Smart fallback — never blocked</>,
      ],
    },
    {
      id: 'pro',
      name: PLAN_META.pro.name,
      priceDisplay: r.pro.display,
      topPill: 'Full agentic',
      capPill: '2× Capacity',
      description: 'For developers & small teams shipping private repos.',
      ctaLabel: 'Choose Pro',
      ctaHref: `/checkout?plan=pro&region=${region}`,
      listHead: 'Everything in Starter, and:',
      features: [
        <><strong>Private repos unlocked</strong></>,
        <>3 parallel specialist agents</>,
        <>Deep tool loop + <code>Judge</code></>,
        <>Priority queue, zero cold waits</>,
        <>2× Starter monthly allowance</>,
      ],
    },
    {
      id: 'pro_plus',
      name: PLAN_META.pro_plus.name,
      priceDisplay: r.pro_plus.display,
      topPill: 'Popular',
      capPill: '3× Capacity',
      description: 'Built for heavy shippers running daily autofixes.',
      ctaLabel: 'Choose Pro+',
      ctaHref: `/checkout?plan=pro_plus&region=${region}`,
      featured: true,
      listHead: 'Everything in Pro, and:',
      features: [
        <>3× Starter monthly allowance</>,
        <>Heavy autofix &amp; planning room</>,
        <>Deeper agentic reviews on big PRs</>,
        <>Priority burst queue</>,
      ],
    },
    {
      id: 'team',
      name: PLAN_META.team.name,
      priceDisplay: r.team.display,
      topPill: 'Teams',
      capPill: '6× Capacity',
      description: 'High-headroom reviews for fast-moving product teams.',
      ctaLabel: 'Choose Team',
      ctaHref: `/checkout?plan=team&region=${region}`,
      listHead: 'Everything in Pro+, and:',
      features: [
        <>6× Starter monthly allowance</>,
        <>Multi-repo team workflows</>,
        <>Highest-priority review queue</>,
        <>Priority email &amp; billing help</>,
      ],
    },
  ];

  const topTiers = [tiers[0], tiers[2], tiers[3]];    // Free, Pro, Pro+ (featured)
  const bottomTiers = [tiers[1], tiers[4]];           // Starter, Team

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

        <div className="pricing-grid-top">
          {topTiers.map((tier) => (
            <PriceCard key={tier.id} tier={tier} />
          ))}
        </div>

        <div className="pricing-grid-bottom-full">
          {bottomTiers.map((tier) => (
            <PriceCard key={tier.id} tier={tier} wide />
          ))}
        </div>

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
