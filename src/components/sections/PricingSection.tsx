'use client';

import { useState } from 'react';

type BillingCycle = 'yearly' | 'monthly';

interface PlanFeature {
  icon: 'spark' | 'terminal' | 'layers' | 'link' | 'shield' | 'bolt' | 'branch' | 'mcp' | 'cpu' | 'users' | 'server' | 'check';
  label: string;
  code?: string;
}

interface PlanTier {
  id: 'starter' | 'team' | 'business';
  name: string;
  yearlyPrice: number;
  monthlyPrice: number;
  cap: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  featured?: boolean;
  listHeading: string;
  features: PlanFeature[];
}

const PLANS: PlanTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    yearlyPrice: 0,
    monthlyPrice: 0,
    cap: 'OPEN SOURCE',
    description: 'For solo developers reviewing personal repositories with their own model key.',
    ctaLabel: 'Get started',
    ctaHref: '#setup',
    listHeading: 'Includes:',
    features: [
      { icon: 'spark', label: 'Bring your own Groq or OpenAI key' },
      { icon: 'terminal', label: 'GitHub Actions workflow review' },
      { icon: 'layers', label: 'Downstream impact tracing' },
      { icon: 'check', label: 'Syntax check on suggestions', code: 'node --check' },
      { icon: 'link', label: 'MIT license & community issues' },
    ],
  },
  {
    id: 'team',
    name: 'Team',
    yearlyPrice: 9,
    monthlyPrice: 11,
    cap: '1–25 REPOS',
    description: 'For product teams shipping shared architecture rules and clean pull requests.',
    ctaLabel: 'Choose Team',
    ctaHref: '#contact',
    featured: true,
    listHeading: 'Everything in Starter, and:',
    features: [
      { icon: 'branch', label: 'Separate remedy PRs', code: 'create_remedy_pr' },
      { icon: 'shield', label: 'Custom rule checks', code: 'clean-architecture.md' },
      { icon: 'mcp', label: 'MCP context bundle configuration' },
      { icon: 'layers', label: 'Multi-repo workflow templates' },
      { icon: 'users', label: 'Team rule onboarding examples' },
    ],
  },
  {
    id: 'business',
    name: 'Business',
    yearlyPrice: 29,
    monthlyPrice: 35,
    cap: 'UNLIMITED',
    description: 'For larger engineering orgs running governed AI review across every service.',
    ctaLabel: 'Choose Business',
    ctaHref: '#contact',
    listHeading: 'Everything in Team, and:',
    features: [
      { icon: 'server', label: 'Self-hosted GitHub runner presets' },
      { icon: 'cpu', label: 'Custom OpenAI-compatible gateways' },
      { icon: 'shield', label: 'Org-wide data-policy checklists' },
      { icon: 'link', label: 'Centralized prompt & rule packs' },
      { icon: 'users', label: 'Priority integration support' },
    ],
  },
];

function FeatureIcon({ kind }: { kind: PlanFeature['icon'] }) {
  switch (kind) {
    case 'spark':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.4l-1.9-5.3L5 10.2l5.1-1.9Z" />
          <path d="M19 4v3m-1.5-1.5h3M5 17v3m-1.5-1.5h3" />
        </svg>
      );
    case 'terminal':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="m7.5 10 2.5 2-2.5 2M12.5 14h4" />
        </svg>
      );
    case 'layers':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 3 9 4.5-9 4.5L3 7.5Z" />
          <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
        </svg>
      );
    case 'link':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 13a4.5 4.5 0 0 0 6.4.4l2.2-2.2a4.5 4.5 0 0 0-6.4-6.4L10.8 6" />
          <path d="M14 11a4.5 4.5 0 0 0-6.4-.4l-2.2 2.2a4.5 4.5 0 0 0 6.4 6.4l1.4-1.2" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2.5 4.5 5.5v6c0 5 3.2 8.2 7.5 10 4.3-1.8 7.5-5 7.5-10v-6Z" />
          <path d="m8.8 11.8 2.2 2.2 4.4-4.4" />
        </svg>
      );
    case 'branch':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="6" cy="5.5" r="2.2" />
          <circle cx="6" cy="18.5" r="2.2" />
          <circle cx="18" cy="7.5" r="2.2" />
          <path d="M6 7.7v8.6M18 9.7v1.3a4.5 4.5 0 0 1-4.5 4.5H10" />
        </svg>
      );
    case 'mcp':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
          <ellipse cx="12" cy="12" rx="4" ry="8.5" />
          <path d="M3.5 12h17" />
        </svg>
      );
    case 'cpu':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" />
          <path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3" />
        </svg>
      );
    case 'server':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3.5" y="4" width="17" height="6.5" rx="1.5" />
          <rect x="3.5" y="13.5" width="17" height="6.5" rx="1.5" />
          <path d="M7.5 7.2h.01M7.5 16.7h.01M12 7.2h4.5M12 16.7h4.5" />
        </svg>
      );
    case 'users':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9.5" cy="8.5" r="3.2" />
          <path d="M3.5 19.5c.6-3.2 2.9-5 6-5s5.4 1.8 6 5" />
          <path d="M16.5 6.5a2.6 2.6 0 0 1 0 5M18 14.8c1.6.6 2.6 2 3 4.2" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13 2 4.5 13h6.5l-1 9L19.5 11H13Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="m8.2 12.2 2.5 2.5 5.2-5.2" />
        </svg>
      );
  }
}

/**
 * Architectural stacked-card emblem echoing the editorial PRICING eyebrow mark.
 */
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
  const [billing, setBilling] = useState<BillingCycle>('yearly');
  const p = standalone ? '/' : '';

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
          <span className="pricing-badge">
            01 · Pricing
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="m2.5 4.5 3.5 3.5 3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>

        <div className="pricing-head">
          <h2 id="pricing-heading" className="pricing-title">
            Find the <span className="pricing-plan-mark">plan</span> that works for you.
          </h2>

          <div className="pricing-toggle" role="group" aria-label="Billing cycle">
            <button
              type="button"
              aria-pressed={billing === 'yearly'}
              onClick={() => setBilling('yearly')}
            >
              Pay Yearly
              <span className="pricing-save-pill">15% saving</span>
            </button>
            <button
              type="button"
              aria-pressed={billing === 'monthly'}
              onClick={() => setBilling('monthly')}
            >
              Monthly
            </button>
          </div>
        </div>

        <div className="pricing-grid">
          {PLANS.map((plan) => {
            const price = billing === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
            return (
              <article
                key={plan.id}
                className={`price-card${plan.featured ? ' featured' : ''}`}
              >
                <div className="price-card-top">
                  <span className="price-tier">{plan.name}</span>
                  {plan.featured && (
                    <span className="price-popular-badge">
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M9.2 1 3 9.2h4.6L6.8 15 13 6.8H8.4Z" />
                      </svg>
                      Most Popular
                    </span>
                  )}
                </div>

                <div className="price-card-body">
                  <div className="price-amount-row">
                    <div className="price-amount">
                      <span className="price-value">${price}</span>
                      <span className="price-unit">/month</span>
                    </div>
                    <span className="price-cap">{plan.cap}</span>
                  </div>

                  <p className="price-desc">{plan.description}</p>

                  <a className="price-cta" href={`${p}${plan.ctaHref}`}>
                    {plan.ctaLabel}
                    {plan.featured && (
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </a>

                  <p className="price-list-head">{plan.listHeading}</p>

                  <ul className="price-features">
                    {plan.features.map((feat) => (
                      <li key={feat.label}>
                        <FeatureIcon kind={feat.icon} />
                        <span>
                          {feat.label}
                          {feat.code && (
                            <>
                              {' '}
                              <code>{feat.code}</code>
                            </>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>

        <p className="pricing-footnote">
          <span>
            Starter is open-source (MIT) and free forever — pay only your LLM provider. Team &amp;
            Business tiers show illustrative managed plans.
          </span>
          <a href={`${p}#faq`}>Read billing &amp; API key FAQ →</a>
        </p>
      </div>
    </section>
  );
}
