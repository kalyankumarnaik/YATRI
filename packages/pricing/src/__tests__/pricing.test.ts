import { describe, expect, it } from 'vitest';
import { VehicleCategoryCode } from '@yatri/types';
import {
  calculateFareBreakdown,
  calculatePoolFareSplit,
  clampSurgeBps,
  createFareLockQuote,
  verifyFareLockQuote,
} from '../index.js';

describe('@yatri/pricing', () => {
  const secret = 'test-farelock-hmac-secret-minimum-32-chars';

  it('computes integer paise breakdown with clamped surge and stacked discounts', () => {
    expect(clampSurgeBps(50_000, 25_000)).toBe(25_000);

    const breakdown = calculateFareBreakdown({
      category: VehicleCategoryCode.EV,
      distanceKm: 10,
      durationMinutes: 25,
      waitingMinutes: 5,
      demandMultiplierBps: 12_000,
      promoDiscountPct: 10,
      promoMaxDiscountPaise: 2_000,
      subscriptionDiscountPct: 15,
    });

    expect(Number.isInteger(breakdown.totalPaise)).toBe(true);
    expect(breakdown.waitingFarePaise).toBe(400); // 2 extra mins * 200
    expect(breakdown.surgeAmountPaise).toBeGreaterThan(0);
    expect(breakdown.discountPaise).toBe(2_000);
    expect(breakdown.subscriptionDiscountPaise).toBeGreaterThan(0);
    expect(breakdown.totalPaise).toBeGreaterThan(0);
  });

  it('creates and verifies FareLock quotes and rejects tampering or expiry', () => {
    const breakdown = calculateFareBreakdown({
      category: VehicleCategoryCode.MINI,
      distanceKm: 6,
      durationMinutes: 16,
    });

    const baseTime = new Date('2026-12-16T10:00:00Z');
    const quote = createFareLockQuote(
      {
        passengerId: 'usr_1',
        category: VehicleCategoryCode.MINI,
        pickup: { lat: 12.9716, lng: 77.5946 },
        destination: { lat: 12.9352, lng: 77.6245 },
        estimatedDistanceKm: 6,
        estimatedDurationMin: 16,
        breakdown,
        ttlSeconds: 180,
        now: baseTime,
      },
      secret,
    );

    expect(verifyFareLockQuote(quote, 'usr_1', secret, new Date('2026-12-16T10:02:00Z'))).toEqual({
      valid: true,
    });

    // Expired
    expect(
      verifyFareLockQuote(quote, 'usr_1', secret, new Date('2026-12-16T10:04:00Z')).valid,
    ).toBe(false);

    // Wrong passenger
    expect(
      verifyFareLockQuote(quote, 'usr_2', secret, new Date('2026-12-16T10:01:00Z')).valid,
    ).toBe(false);

    // Tampered price
    const tampered = {
      ...quote,
      breakdown: { ...quote.breakdown, totalPaise: 100 },
    };
    expect(
      verifyFareLockQuote(tampered, 'usr_1', secret, new Date('2026-12-16T10:01:00Z')).valid,
    ).toBe(false);
  });

  it('splits Pool fares in integer paise preserving exact sum', () => {
    const shares = calculatePoolFareSplit(18500, [6, 4]);
    expect(shares).toEqual([11100, 7400]);
    expect(shares[0]! + shares[1]!).toBe(18500);
  });
});
