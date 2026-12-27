import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AFFILIATE_TIERS,
  ALL_REGIONS,
  FREE_MAX_REPOS,
  PLAN_LIMITS,
  PLAN_META,
  PRICING,
  UPGRADE_PRICE,
  fetchDetectedRegion,
  formatPrice,
  getUserRegion,
  mapCountryToRegion,
} from '../src/lib/pricing.ts';

const PAID_TIERS = ['starter', 'pro', 'pro_plus', 'team'];
const ALL_TIERS = ['free', ...PAID_TIERS];

describe('Pricing & 30% AI Budget-Cap Invariants (Runtime)', () => {
  it('enforces exact tier metadata, limits, and free repo cap', () => {
    assert.equal(FREE_MAX_REPOS, 5);
    let prevLimit = 0;
    for (const tier of ALL_TIERS) {
      assert.ok(PLAN_META[tier]?.name, `Missing metadata for ${tier}`);
      assert.ok(PLAN_LIMITS[tier] > prevLimit, `Non-increasing limit for ${tier}`);
      prevLimit = PLAN_LIMITS[tier];
    }
    assert.equal(PLAN_LIMITS.free, 15);
    assert.equal(PLAN_LIMITS.starter, 450);
    assert.equal(PLAN_LIMITS.pro, 1000);
    assert.equal(PLAN_LIMITS.pro_plus, 1500);
    assert.equal(PLAN_LIMITS.team, 3000);
  });

  it('keeps internal spend and model names out of plan labels',()=>{
    for(const meta of Object.values(PLAN_META)) assert.doesNotMatch(JSON.stringify(meta), /AI cap|OpenRouter|:free|\$[0-9]|30%/i)
  });

  it('has strictly monotonically increasing prices across all regions and valid upgrade labels', () => {
    assert.ok(ALL_REGIONS.length >= 18);
    for (const region of ALL_REGIONS) {
      let prev = 0;
      for (const tier of PAID_TIERS) {
        const curr = PRICING[region][tier].price;
        assert.ok(curr > prev, `Non-increasing price for ${region}.${tier}: ${curr} <= ${prev}`);
        prev = curr;
      }
      assert.ok(UPGRADE_PRICE[region]?.length > 0, `Missing upgrade price label for ${region}`);
    }
  });

  it('mapCountryToRegion maps direct countries, EU countries, and falls back to US', () => {
    assert.equal(mapCountryToRegion('IN'), 'IN');
    assert.equal(mapCountryToRegion('JP'), 'JP');
    assert.equal(mapCountryToRegion('CA'), 'CA');
    assert.equal(mapCountryToRegion('AU'), 'AU');
    assert.equal(mapCountryToRegion('DE'), 'EU');
    assert.equal(mapCountryToRegion('FR'), 'EU');
    assert.equal(mapCountryToRegion('ZZ'), 'US');
    assert.equal(mapCountryToRegion(null), 'US');
  });

  it('matches exact expected USD pricing table and affiliate thresholds', () => {
    assert.equal(PRICING.US.starter.price, 299);
    assert.equal(PRICING.US.pro.price, 599);
    assert.equal(PRICING.US.pro_plus.price, 899);
    assert.equal(PRICING.US.team.price, 1900);
    assert.equal(AFFILIATE_TIERS.free.requiredReferrals, 0);
    assert.ok(AFFILIATE_TIERS.pro.requiredReferrals > AFFILIATE_TIERS.starter.requiredReferrals);
  });

  it('getUserRegion safely normalizes valid overrides and falls back on invalid inputs', () => {
    assert.equal(getUserRegion('IN'), 'IN');
    assert.equal(getUserRegion('GB'), 'GB');
    assert.equal(getUserRegion('EU'), 'EU');
    assert.equal(getUserRegion('US'), 'US');
    assert.equal(getUserRegion('INVALID_ZZ'), 'US');
    assert.equal(getUserRegion('__proto__'), 'US');
    assert.equal(getUserRegion('toString'), 'US');
    assert.equal(getUserRegion(null), 'US');
  });

  it('getUserRegion detects regions from browser timezone and locale signals', () => {
    const origWindow = globalThis.window;
    const origNavigator = globalThis.navigator;
    const origDTF = Intl.DateTimeFormat;
    try {
      globalThis.window = {};
      const cases = [
        ['Asia/Kolkata', 'en-US', 'IN'],
        ['Asia/Calcutta', 'en-US', 'IN'],
        ['Europe/London', 'en-US', 'GB'],
        ['Asia/Tokyo', 'en-US', 'JP'],
        ['Asia/Singapore', 'en-US', 'SG'],
        ['Asia/Hong_Kong', 'en-US', 'HK'],
        ['Asia/Jerusalem', 'en-US', 'IL'],
        ['Australia/Sydney', 'en-US', 'AU'],
        ['Pacific/Auckland', 'en-US', 'NZ'],
        ['Europe/Zurich', 'en-US', 'CH'],
        ['Europe/Stockholm', 'en-US', 'SE'],
        ['Europe/Oslo', 'en-US', 'NO'],
        ['Europe/Copenhagen', 'en-US', 'DK'],
        ['Europe/Warsaw', 'en-US', 'PL'],
        ['America/Sao_Paulo', 'en-US', 'BR'],
        ['America/Mexico_City', 'en-US', 'MX'],
        ['America/Toronto', 'en-US', 'CA'],
        ['America/Vancouver', 'en-US', 'CA'],
        ['America/New_York', 'de-DE', 'EU'],
        ['Europe/Berlin', 'en-US', 'EU'],
        ['America/New_York', 'en-US', 'US'],
      ];
      for (const [tz, lang, expected] of cases) {
        Object.defineProperty(globalThis, 'navigator', {
          configurable: true,
          value: { language: lang, languages: [lang] },
        });
        Intl.DateTimeFormat = function () {
          return { resolvedOptions: () => ({ timeZone: tz }) };
        };
        assert.equal(getUserRegion(), expected, `Expected ${expected} for ${tz} / ${lang}`);
      }
      // Error inside Intl falls back safely to US
      Intl.DateTimeFormat = function () {
        throw new Error('intl broken');
      };
      assert.equal(getUserRegion(), 'US');
    } finally {
      globalThis.window = origWindow;
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: origNavigator });
      Intl.DateTimeFormat = origDTF;
    }
  });

  it('fetchDetectedRegion deduplicates inflight calls, caches valid region, and falls back to US', async () => {
    const origFetch = globalThis.fetch;
    try {
      // Failed fetch falls back to US
      globalThis.fetch = async () => { throw new Error('offline'); };
      assert.equal(await fetchDetectedRegion(true), 'US');

      // Invalid/prototype region falls back to US
      globalThis.fetch = async () => Response.json({ region: '__proto__' });
      assert.equal(await fetchDetectedRegion(true), 'US');

      // Concurrent valid fetches deduplicate into 1 network request and cache result
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        await new Promise((r) => setTimeout(r, 10));
        return Response.json({ region: 'JP' });
      };
      const [a, b] = await Promise.all([fetchDetectedRegion(true), fetchDetectedRegion(true)]);
      assert.equal(a, 'JP');
      assert.equal(b, 'JP');
      assert.equal(calls, 1);
      assert.equal(await fetchDetectedRegion(false), 'JP');
      assert.equal(calls, 1);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('formatPrice returns exact display string for every region and paid tier', () => {
    for (const region of ALL_REGIONS) {
      for (const tier of PAID_TIERS) {
        assert.equal(formatPrice(region, tier), PRICING[region][tier].display);
        assert.ok(formatPrice(region, tier).length > 0);
      }
    }
  });
});
