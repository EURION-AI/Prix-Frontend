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
    assert.equal(PLAN_LIMITS.free, 30);
    assert.equal(PLAN_LIMITS.starter, 450);
    assert.equal(PLAN_LIMITS.pro, 1000);
    assert.equal(PLAN_LIMITS.pro_plus, 1500);
    assert.equal(PLAN_LIMITS.team, 3000);
  });

  it('keeps USD AI caps strictly <= 30.2% of plan price and positive for paid tiers', () => {
    const expectedCaps = {
      free: 0,
      starter: 0.9,
      pro: 1.8,
      pro_plus: 2.7,
      team: 5.7,
    };

    assert.ok(PLAN_META.free.capUsd.includes('$0.00'));
    for (const tier of PAID_TIERS) {
      const priceUsd = PRICING.US[tier].price / 100;
      const cap = expectedCaps[tier];
      assert.ok(PLAN_META[tier].capUsd.includes(`$${cap.toFixed(2)}`), `Cap label mismatch for ${tier}`);
      const ratio = cap / priceUsd;
      assert.ok(ratio > 0.29 && ratio <= 0.302, `${tier} AI cap ratio out of bounds: ${ratio}`);
    }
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
    assert.equal(getUserRegion(null), 'US');
  });
});
