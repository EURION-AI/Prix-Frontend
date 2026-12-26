/**
 * Single Source of Truth for PRIX Frontend Pricing (30% AI Budget-Cap Tiers)
 * Mirrors D:\PRIX-2027/src/billing/constants.ts and src/budget.ts.
 */

export const PRICING = {
  IN: {
    starter: { price: 24900, currency: 'INR', symbol: '₹', display: '₹249' },
    pro: { price: 49900, currency: 'INR', symbol: '₹', display: '₹499' },
    pro_plus: { price: 74900, currency: 'INR', symbol: '₹', display: '₹749' },
    team: { price: 159900, currency: 'INR', symbol: '₹', display: '₹1,599' },
  },
  GB: {
    starter: { price: 249, currency: 'GBP', symbol: '£', display: '£2.49' },
    pro: { price: 499, currency: 'GBP', symbol: '£', display: '£4.99' },
    pro_plus: { price: 699, currency: 'GBP', symbol: '£', display: '£6.99' },
    team: { price: 1499, currency: 'GBP', symbol: '£', display: '£14.99' },
  },
  EU: {
    starter: { price: 279, currency: 'EUR', symbol: '€', display: '€2.79' },
    pro: { price: 549, currency: 'EUR', symbol: '€', display: '€5.49' },
    pro_plus: { price: 829, currency: 'EUR', symbol: '€', display: '€8.29' },
    team: { price: 1749, currency: 'EUR', symbol: '€', display: '€17.49' },
  },
  US: {
    starter: { price: 299, currency: 'USD', symbol: '$', display: '$2.99' },
    pro: { price: 599, currency: 'USD', symbol: '$', display: '$5.99' },
    pro_plus: { price: 899, currency: 'USD', symbol: '$', display: '$8.99' },
    team: { price: 1900, currency: 'USD', symbol: '$', display: '$19.00' },
  },
} as const;

export type Region = keyof typeof PRICING;
export type PaidPlan = 'starter' | 'pro' | 'pro_plus' | 'team';
export type PlanTier = 'free' | PaidPlan;

export const PLAN_META: Record<
  PlanTier,
  { name: string; capUsd: string; prsCovered: string; tagline: string; featured?: boolean }
> = {
  free: {
    name: 'Free',
    capUsd: '$0.00 AI cap',
    prsCovered: '15–30 PRs/mo',
    tagline: 'Free models only (:free OpenRouter routing). Zero cost, zero risk.',
  },
  starter: {
    name: 'Starter',
    capUsd: '$0.90 AI cap (30%)',
    prsCovered: '~117–409 PRs/mo',
    tagline: 'For solo developers shipping daily with agentic PR reviews.',
  },
  pro: {
    name: 'Pro',
    capUsd: '$1.80 AI cap (30%)',
    prsCovered: '~234–818 PRs/mo',
    tagline: 'Full multi-agent reviews + private repos + smart auto-degradation.',
    featured: true,
  },
  pro_plus: {
    name: 'Pro+',
    capUsd: '$2.70 AI cap (30%)',
    prsCovered: '~351–1,227 PRs/mo',
    tagline: 'For power builders running high-volume repositories and autofixes.',
  },
  team: {
    name: 'Team',
    capUsd: '$5.70 AI cap (30%)',
    prsCovered: '~740–2,591 PRs/mo',
    tagline: 'Shared engineering teams with high AI budget headroom.',
  },
};

export const PLAN_LIMITS: Record<PlanTier, number> = {
  free: 30,
  starter: 450,
  pro: 1000,
  pro_plus: 1500,
  team: 3000,
};

export const FREE_MAX_REPOS = 5;

export const UPGRADE_PRICE: Record<Region, string> = {
  IN: '₹250',
  US: '$3.00',
  GB: '£2.50',
  EU: '€2.70',
};

export const AFFILIATE_TIERS = {
  free: { requiredReferrals: 0 },
  starter: { requiredReferrals: 2 },
  pro: { requiredReferrals: 3 },
} as const;

export function getUserRegion(forcedRegion?: string | null): Region {
  if (forcedRegion && ['IN', 'US', 'GB', 'EU'].includes(forcedRegion)) {
    return forcedRegion as Region;
  }
  if (typeof window === 'undefined') {
    return 'US';
  }
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const locale = (navigator.language || 'en-US').toUpperCase();
    const langs = (navigator.languages || []).map((l) => l.toUpperCase());

    if (
      timezone === 'Asia/Kolkata' ||
      timezone === 'Asia/Calcutta' ||
      locale.endsWith('-IN') ||
      langs.some((l) => l.endsWith('-IN'))
    ) {
      return 'IN';
    }
    if (
      timezone.includes('Europe/London') ||
      locale.includes('-GB') ||
      langs.some((l) => l.includes('-GB'))
    ) {
      return 'GB';
    }
    const euLocales = ['DE', 'FR', 'ES', 'IT', 'NL', 'PT', 'PL', 'SV', 'NO', 'DA', 'FI'];
    if (
      (timezone.includes('Europe') && !timezone.includes('London')) ||
      euLocales.some((eu) => locale.endsWith(`-${eu}`) || langs.some((l) => l.endsWith(`-${eu}`)))
    ) {
      return 'EU';
    }
  } catch {
    // default US
  }
  return 'US';
}

export function formatPrice(region: Region, plan: PaidPlan): string {
  return PRICING[region][plan].display;
}
