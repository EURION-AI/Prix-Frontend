'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PLAN_META, PRICING, getUserRegion, type PaidPlan, type Region } from '@/lib/pricing';

interface DisplayTier {
  id: 'free' | PaidPlan;
  name: string;
  priceDisplay: string;
  capLabel: string;
  prsLabel: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  featured?: boolean;
  features: string[];
}

function PricingStackEmblem() {
  return (
    <svg className="pricing-emblem" viewBox="0 0 64 52" fill="none" aria-hidden="true">
      <path className="card-leaf leaf-1" d="M6 15 19 6v33L6 46Z" stroke="currentColor" strokeWidth="1.4" opacity="0.4" />
      <path className="card-leaf leaf-2" d="M11 16 24 7v33l-13 7Z" stroke="currentColor" strokeWidth="1.4" opacity="0.58" />
      <path className="card-leaf leaf-3" d="M16 17 29 8v33l-13 7Z" stroke="currentColor" strokeWidth="1.4" opacity="0.78" />
      <path className="card-leaf leaf-4" d="M21 18 35 9v34l-14 7Z" fill="var(--paper)" stroke="currentColor" strokeWidth="1.6" />
      <path d="M29 19 42 12v25l-13 7Z" fill="currentColor" opacity="0.92" />
      <path d="M29 22 38 17v18l-9 5Z" fill="var(--accent)" opacity="0.88" />
    </svg>
  );
}

export function PricingSection({ standalone = false }: { standalone?: boolean }) {
  const [region, setRegion] = useState<Region>('US');

  useEffect(() => {
    setRegion(getUserRegion());
  }, []);

  const r = PRICING[region];
  const freeSymbol = r.starter.symbol;

  const tiers: DisplayTier[] = [
    {
      id: 'free',
      name: PLAN_META.free.name,
      priceDisplay: `${freeSymbol}0`,
      capLabel: PLAN_META.free.capUsd,
      prsLabel: PLAN_META.free.prsCovered,
      description: PLAN_META.free.tagline,
      ctaLabel: 'Start free',
      ctaHref: '/login',
      features: [
        'Routes strictly to :free models',
        'Up to 5 public repositories',
        'PR review summaries & inline hints',
        'Zero surprise charges ever',
      ],
    },
    {
      id: 'starter',
      name: PLAN_META.starter.name,
      priceDisplay: r.starter.display,
      capLabel: PLAN_META.starter.capUsd,
      prsLabel: PLAN_META.starter.prsCovered,
      description: PLAN_META.starter.tagline,
      ctaLabel: 'Choose Starter',
      ctaHref: `/checkout?plan=starter&region=${region}`,
      features: [
        'Unlimited repositories',
        'Full DS V4.1 Flash agentic reviews',
        '75% cap → Lite mode (never hard-cuts)',
        '100% cap → graceful :free model fallback',
      ],
    },
    {
      id: 'pro',
      name: PLAN_META.pro.name,
      priceDisplay: r.pro.display,
      capLabel: PLAN_META.pro.capUsd,
      prsLabel: PLAN_META.pro.prsCovered,
      description: PLAN_META.pro.tagline,
      ctaLabel: 'Choose Pro',
      ctaHref: `/checkout?plan=pro&region=${region}`,
      featured: true,
      features: [
        'Private repositories supported',
        '3 parallel specialist micro-agents',
        'Bounded tool loop + Global Judge',
        '3-stage budget cap protection',
      ],
    },
    {
      id: 'pro_plus',
      name: PLAN_META.pro_plus.name,
      priceDisplay: r.pro_plus.display,
      capLabel: PLAN_META.pro_plus.capUsd,
      prsLabel: PLAN_META.pro_plus.prsCovered,
      description: PLAN_META.pro_plus.tagline,
      ctaLabel: 'Choose Pro+',
      ctaHref: `/checkout?plan=pro_plus&region=${region}`,
      features: [
        'Everything in Pro',
        '50% larger monthly AI budget cap',
        'Priority autofix & issue planning',
        'Razorpay (India) & PayPal (Global)',
      ],
    },
    {
      id: 'team',
      name: PLAN_META.team.name,
      priceDisplay: r.team.display,
      capLabel: PLAN_META.team.capUsd,
      prsLabel: PLAN_META.team.prsCovered,
      description: PLAN_META.team.tagline,
      ctaLabel: 'Choose Team',
      ctaHref: `/checkout?plan=team&region=${region}`,
      features: [
        'Everything in Pro+',
        'Massive $5.70/mo AI budget headroom',
        'Up to ~2,591 PRs/mo on DS V4.1 Flash',
        'Shared org rule packs & AGENTS.md',
      ],
    },
  ];

  return (
    <section
      id="pricing"
      className={`pricing-section${standalone ? ' pricing-standalone' : ''}`}
      aria-labelledby="pricing-heading"
    >
      {!standalone && <div className="passage pricing-cut" aria-hidden="true" />}
      <div className="wrap pricing-inner">
        <div className="pricing-eyebrow-row">
          <PricingStackEmblem />
          <span className="pricing-badge">01 · Transparent 30% Budget Caps</span>
        </div>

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

        <div
          className="pricing-grid"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}
        >
          {tiers.map((tier) => (
            <article
              key={tier.id}
              className={`price-card${tier.featured ? ' featured' : ''}`}
            >
              <div className="price-card-top">
                <span className="price-tier">{tier.name}</span>
                {tier.featured && <span className="price-popular-badge">Most Popular</span>}
              </div>

              <div className="price-card-body">
                <div className="price-amount-row">
                  <div className="price-amount">
                    <span className="price-value">{tier.priceDisplay}</span>
                    <span className="price-unit">/month</span>
                  </div>
                  <span className="price-cap">{tier.capLabel}</span>
                </div>

                <p className="price-desc">{tier.description}</p>
                <p style={{ fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--mono)', marginTop: -8 }}>
                  {tier.prsLabel}
                </p>

                <Link className="price-cta" href={tier.ctaHref}>
                  {tier.ctaLabel}
                </Link>

                <ul className="price-features">
                  {tier.features.map((feat) => (
                    <li key={feat}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="m8.2 12.2 2.5 2.5 5.2-5.2" />
                      </svg>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <p className="pricing-footnote">
          <span>
            Every paid tier enforces a 30% monthly AI budget cap: full agentic mode (0–75%),
            lite mode (75–100%), and automatic :free model fallback at 100% — zero surprise bills.
          </span>
          <Link href="/affiliate">Earn Starter or Pro free via referrals →</Link>
        </p>
      </div>
    </section>
  );
}
