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
  US: {
    starter: { price: 299, currency: 'USD', symbol: '$', display: '$2.99' },
    pro: { price: 599, currency: 'USD', symbol: '$', display: '$5.99' },
    pro_plus: { price: 899, currency: 'USD', symbol: '$', display: '$8.99' },
    team: { price: 1900, currency: 'USD', symbol: '$', display: '$19.00' },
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
  CA: {
    starter: { price: 399, currency: 'CAD', symbol: 'CA$', display: 'CA$3.99' },
    pro: { price: 799, currency: 'CAD', symbol: 'CA$', display: 'CA$7.99' },
    pro_plus: { price: 1199, currency: 'CAD', symbol: 'CA$', display: 'CA$11.99' },
    team: { price: 2599, currency: 'CAD', symbol: 'CA$', display: 'CA$25.99' },
  },
  AU: {
    starter: { price: 449, currency: 'AUD', symbol: 'A$', display: 'A$4.49' },
    pro: { price: 899, currency: 'AUD', symbol: 'A$', display: 'A$8.99' },
    pro_plus: { price: 1349, currency: 'AUD', symbol: 'A$', display: 'A$13.49' },
    team: { price: 2899, currency: 'AUD', symbol: 'A$', display: 'A$28.99' },
  },
  SG: {
    starter: { price: 399, currency: 'SGD', symbol: 'S$', display: 'S$3.99' },
    pro: { price: 799, currency: 'SGD', symbol: 'S$', display: 'S$7.99' },
    pro_plus: { price: 1199, currency: 'SGD', symbol: 'S$', display: 'S$11.99' },
    team: { price: 2499, currency: 'SGD', symbol: 'S$', display: 'S$24.99' },
  },
  NZ: {
    starter: { price: 499, currency: 'NZD', symbol: 'NZ$', display: 'NZ$4.99' },
    pro: { price: 999, currency: 'NZD', symbol: 'NZ$', display: 'NZ$9.99' },
    pro_plus: { price: 1499, currency: 'NZD', symbol: 'NZ$', display: 'NZ$14.99' },
    team: { price: 3199, currency: 'NZD', symbol: 'NZ$', display: 'NZ$31.99' },
  },
  CH: {
    starter: { price: 269, currency: 'CHF', symbol: 'CHF ', display: 'CHF 2.69' },
    pro: { price: 529, currency: 'CHF', symbol: 'CHF ', display: 'CHF 5.29' },
    pro_plus: { price: 799, currency: 'CHF', symbol: 'CHF ', display: 'CHF 7.99' },
    team: { price: 1699, currency: 'CHF', symbol: 'CHF ', display: 'CHF 16.99' },
  },
  JP: {
    starter: { price: 450, currency: 'JPY', symbol: '¥', display: '¥450' },
    pro: { price: 900, currency: 'JPY', symbol: '¥', display: '¥900' },
    pro_plus: { price: 1350, currency: 'JPY', symbol: '¥', display: '¥1,350' },
    team: { price: 2900, currency: 'JPY', symbol: '¥', display: '¥2,900' },
  },
  SE: {
    starter: { price: 2900, currency: 'SEK', symbol: 'kr ', display: 'kr 29' },
    pro: { price: 5900, currency: 'SEK', symbol: 'kr ', display: 'kr 59' },
    pro_plus: { price: 8900, currency: 'SEK', symbol: 'kr ', display: 'kr 89' },
    team: { price: 19900, currency: 'SEK', symbol: 'kr ', display: 'kr 199' },
  },
  NO: {
    starter: { price: 2900, currency: 'NOK', symbol: 'kr ', display: 'kr 29' },
    pro: { price: 5900, currency: 'NOK', symbol: 'kr ', display: 'kr 59' },
    pro_plus: { price: 8900, currency: 'NOK', symbol: 'kr ', display: 'kr 89' },
    team: { price: 19900, currency: 'NOK', symbol: 'kr ', display: 'kr 199' },
  },
  DK: {
    starter: { price: 1900, currency: 'DKK', symbol: 'kr ', display: 'kr 19' },
    pro: { price: 3900, currency: 'DKK', symbol: 'kr ', display: 'kr 39' },
    pro_plus: { price: 5900, currency: 'DKK', symbol: 'kr ', display: 'kr 59' },
    team: { price: 12900, currency: 'DKK', symbol: 'kr ', display: 'kr 129' },
  },
  PL: {
    starter: { price: 1199, currency: 'PLN', symbol: 'zł', display: 'zł11.99' },
    pro: { price: 2399, currency: 'PLN', symbol: 'zł', display: 'zł23.99' },
    pro_plus: { price: 3599, currency: 'PLN', symbol: 'zł', display: 'zł35.99' },
    team: { price: 7599, currency: 'PLN', symbol: 'zł', display: 'zł75.99' },
  },
  HK: {
    starter: { price: 2300, currency: 'HKD', symbol: 'HK$', display: 'HK$23' },
    pro: { price: 4600, currency: 'HKD', symbol: 'HK$', display: 'HK$46' },
    pro_plus: { price: 6900, currency: 'HKD', symbol: 'HK$', display: 'HK$69' },
    team: { price: 14900, currency: 'HKD', symbol: 'HK$', display: 'HK$149' },
  },
  BR: {
    starter: { price: 1690, currency: 'BRL', symbol: 'R$', display: 'R$16.90' },
    pro: { price: 3390, currency: 'BRL', symbol: 'R$', display: 'R$33.90' },
    pro_plus: { price: 4990, currency: 'BRL', symbol: 'R$', display: 'R$49.90' },
    team: { price: 10990, currency: 'BRL', symbol: 'R$', display: 'R$109.90' },
  },
  MX: {
    starter: { price: 5900, currency: 'MXN', symbol: 'MX$', display: 'MX$59' },
    pro: { price: 11900, currency: 'MXN', symbol: 'MX$', display: 'MX$119' },
    pro_plus: { price: 17900, currency: 'MXN', symbol: 'MX$', display: 'MX$179' },
    team: { price: 37900, currency: 'MXN', symbol: 'MX$', display: 'MX$379' },
  },
  IL: {
    starter: { price: 1090, currency: 'ILS', symbol: '₪', display: '₪10.90' },
    pro: { price: 2190, currency: 'ILS', symbol: '₪', display: '₪21.90' },
    pro_plus: { price: 3290, currency: 'ILS', symbol: '₪', display: '₪32.90' },
    team: { price: 6990, currency: 'ILS', symbol: '₪', display: '₪69.90' },
  },
} as const;

export type Region = keyof typeof PRICING;
export const ALL_REGIONS = Object.keys(PRICING) as Region[];
export type PaidPlan = 'starter' | 'pro' | 'pro_plus' | 'team';
export type PlanTier = 'free' | PaidPlan;

export const PLAN_META: Record<
  PlanTier,
  { name: string; capUsd: string; prsCovered: string; tagline: string; featured?: boolean }
> = {
  free: {
    name: 'Free',
    capUsd: 'Adaptive AI usage',
    tagline: 'Public repositories with standard reviews.',
    prsCovered: '15 reviews/month, 5/day',
  },
  starter: {
    name: 'Starter',
    capUsd: 'Adaptive AI usage',
    prsCovered: '400 reviews and fixes, 50 plans/month',
    tagline: 'For solo developers shipping daily with agentic PR reviews.',
  },
  pro: {
    name: 'Pro',
    capUsd: 'Adaptive AI usage',
    prsCovered: '1,000 operations/month',
    tagline: 'Full multi-agent reviews + private repos + smart auto-degradation.',
    featured: true,
  },
  pro_plus: {
    name: 'Pro+',
    capUsd: 'Adaptive AI usage',
    prsCovered: '1,500 operations/month',
    tagline: 'For power builders running high-volume repositories and autofixes.',
  },
  team: {
    name: 'Team',
    capUsd: 'Adaptive AI usage',
    prsCovered: '3,000 operations/month',
    tagline: 'Shared engineering teams with high AI budget headroom.',
  },
};

export const PLAN_LIMITS: Record<PlanTier, number> = {
  free: 15,
  starter: 400,
  pro: 1000,
  pro_plus: 1500,
  team: 3000,
};

export const PLAN_RANK: Record<PlanTier, number> = {
  free: 0,
  starter: 1,
  pro: 2,
  pro_plus: 3,
  team: 4,
};

export function isValidPaidPlan(plan: string | null | undefined): plan is PaidPlan {
  return plan === 'starter' || plan === 'pro' || plan === 'pro_plus' || plan === 'team';
}

export function isValidUpgradePair(from: string | null | undefined, to: string | null | undefined): boolean {
  if (!isValidPaidPlan(from) || !isValidPaidPlan(to)) return false;
  return PLAN_RANK[to] > PLAN_RANK[from];
}

export function formatMinorAmount(amount: number, currency: string, symbol: string): string {
  if (currency === 'JPY') {
    return `${symbol}${Math.round(amount).toLocaleString('en-US')}`;
  }
  const major = amount / 100;
  const formatted =
    currency === 'SEK' || currency === 'NOK' || currency === 'DKK' || currency === 'HKD' || currency === 'MXN'
      ? Math.round(major).toLocaleString('en-US')
      : major.toLocaleString('en-US', { minimumFractionDigits: currency === 'INR' && Number.isInteger(major) ? 0 : 2, maximumFractionDigits: 2 });
  return `${symbol}${formatted}`;
}

export function getUpgradePriceInfo(
  from: string | null | undefined,
  to: string | null | undefined,
  region: Region,
): { amount: number; currency: string; display: string } | null {
  if (!isValidPaidPlan(from) || !isValidPaidPlan(to) || !isValidUpgradePair(from, to)) return null;
  const target = PRICING[region][to];
  const source = PRICING[region][from];
  const amount = target.price - source.price;
  if (!Number.isSafeInteger(amount) || amount <= 0) return null;
  return {
    amount,
    currency: target.currency,
    display: formatMinorAmount(amount, target.currency, target.symbol),
  };
}

export const FREE_MAX_REPOS = 5;

export const UPGRADE_PRICE: Record<Region, string> = {
  IN: '₹250',
  US: '$3.00',
  GB: '£2.50',
  EU: '€2.70',
  CA: 'CA$4.00',
  AU: 'A$4.50',
  SG: 'S$4.00',
  NZ: 'NZ$5.00',
  CH: 'CHF 2.60',
  JP: '¥450',
  SE: 'kr 30',
  NO: 'kr 30',
  DK: 'kr 20',
  PL: 'zł12.00',
  HK: 'HK$23',
  BR: 'R$17.00',
  MX: 'MX$60',
  IL: '₪11.00',
};

export const AFFILIATE_TIERS = {
  free: { requiredReferrals: 0 },
  starter: { requiredReferrals: 2 },
  pro: { requiredReferrals: 3 },
} as const;

const EU_EURO_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU',
  'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'RO', 'SK', 'SI', 'ES',
]);

const DIRECT_COUNTRY_REGIONS: Record<string, Region> = {
  IN: 'IN',
  US: 'US',
  GB: 'GB',
  UK: 'GB',
  CA: 'CA',
  AU: 'AU',
  SG: 'SG',
  NZ: 'NZ',
  CH: 'CH',
  JP: 'JP',
  SE: 'SE',
  NO: 'NO',
  DK: 'DK',
  PL: 'PL',
  HK: 'HK',
  BR: 'BR',
  MX: 'MX',
  IL: 'IL',
};

export function mapCountryToRegion(countryCode: string | null | undefined): Region {
  const code = (countryCode || '').trim().toUpperCase();
  if (code in DIRECT_COUNTRY_REGIONS) return DIRECT_COUNTRY_REGIONS[code];
  if (EU_EURO_COUNTRIES.has(code)) return 'EU';
  return 'US';
}

export function getUserRegion(forcedRegion?: string | null): Region {
  if (forcedRegion && Object.prototype.hasOwnProperty.call(PRICING, forcedRegion)) {
    return forcedRegion as Region;
  }
  if (typeof window === 'undefined') {
    return 'US';
  }
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const locale = (navigator.language || 'en-US').toUpperCase();
    const langs = (navigator.languages || []).map((l) => l.toUpperCase());
    const hasLangSuffix = (suffix: string) =>
      locale.endsWith(`-${suffix}`) || langs.some((l) => l.endsWith(`-${suffix}`));

    if (timezone === 'Asia/Kolkata' || timezone === 'Asia/Calcutta' || hasLangSuffix('IN')) return 'IN';
    if (timezone === 'Europe/London' || hasLangSuffix('GB')) return 'GB';
    if (timezone === 'Asia/Tokyo' || hasLangSuffix('JP')) return 'JP';
    if (timezone === 'Asia/Singapore' || hasLangSuffix('SG')) return 'SG';
    if (timezone === 'Asia/Hong_Kong' || hasLangSuffix('HK')) return 'HK';
    if (timezone === 'Asia/Jerusalem' || hasLangSuffix('IL')) return 'IL';
    if (timezone.startsWith('Australia/') || hasLangSuffix('AU')) return 'AU';
    if (timezone === 'Pacific/Auckland' || hasLangSuffix('NZ')) return 'NZ';
    if (timezone === 'Europe/Zurich' || hasLangSuffix('CH')) return 'CH';
    if (timezone === 'Europe/Stockholm' || hasLangSuffix('SE')) return 'SE';
    if (timezone === 'Europe/Oslo' || hasLangSuffix('NO')) return 'NO';
    if (timezone === 'Europe/Copenhagen' || hasLangSuffix('DK')) return 'DK';
    if (timezone === 'Europe/Warsaw' || hasLangSuffix('PL')) return 'PL';
    if (timezone.startsWith('America/Sao_Paulo') || hasLangSuffix('BR')) return 'BR';
    if (timezone.startsWith('America/Mexico_City') || hasLangSuffix('MX')) return 'MX';
    if (timezone.startsWith('America/Toronto') || timezone.startsWith('America/Vancouver') || hasLangSuffix('CA')) return 'CA';

    for (const eu of EU_EURO_COUNTRIES) {
      if (hasLangSuffix(eu)) return 'EU';
    }
    if (timezone.startsWith('Europe/')) return 'EU';
  } catch {
    // default US
  }
  return 'US';
}

let cachedDetectedRegion: Region | null = null;
let inflightRegionPromise: Promise<Region> | null = null;

/**
 * Fetches the user's real Geo-IP region from `/api/region` (Vercel `x-vercel-ip-country`),
 * using the same US fallback as the backend proxy.
 */
export async function fetchDetectedRegion(force=false): Promise<Region> {
  if (!force && cachedDetectedRegion) return cachedDetectedRegion;
  if (inflightRegionPromise) return inflightRegionPromise;

  inflightRegionPromise = (async () => {
    try {
      const res = await fetch('/api/region', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (
          data &&
          typeof data?.region === 'string' &&
          Object.prototype.hasOwnProperty.call(PRICING, data.region)
        ) {
          cachedDetectedRegion = data.region as Region;
          return cachedDetectedRegion;
        }
      }
    } catch {
      // Match the proxy fallback.
    }
    return 'US';
  })().finally(() => {
    inflightRegionPromise = null;
  });

  return inflightRegionPromise;
}

export function formatPrice(region: Region, plan: PaidPlan): string {
  return PRICING[region][plan].display;
}
