import { describe, expect, it } from 'vitest';
import { YATRI_BRAND } from '@yatri/config';
import { VehicleCategoryCode } from '@yatri/types';
import {
  calculateFareBreakdown,
  calculatePoolFareSplit,
  clampSurgeBps,
  createFareLockQuote,
  verifyFareLockQuote,
} from '../index.js';

describe('@yatri/pricing dynamic pricing rules', () => {
  it('clamps surge multiplier between 1.0x floor and policy max ceiling (<= 3.0x absolute)', () => {
    expect(clampSurgeBps(5_000)).toBe(10_000);
    expect(clampSurgeBps(10_000)).toBe(10_000);
    expect(clampSurgeBps(14_500)).toBe(14_500);
    expect(clampSurgeBps(50_000)).toBe(YATRI_BRAND.fareLockDefaults.maxSurgeMultiplierBps);
    expect(clampSurgeBps(50_000, 25_000)).toBe(25_000);
    expect(clampSurgeBps(50_000, 45_000)).toBe(30_000);
  });

  it('enforces category minimum fare floor when distance and duration are zero', () => {
    const bike = calculateFareBreakdown({
      category: VehicleCategoryCode.BIKE,
      distanceKm: 0,
      durationMinutes: 0,
      platformFeePaise: 0,
      taxBps: 0,
    });
    expect(bike.totalPaise).toBeGreaterThanOrEqual(2500);
    expect(bike.currency).toBe('INR');
  });

  it('charges waiting fare only after 3 free grace minutes', () => {
    const freeWait = calculateFareBreakdown({
      category: VehicleCategoryCode.AUTO,
      distanceKm: 4,
      durationMinutes: 12,
      waitingMinutes: 3,
    });
    expect(freeWait.waitingFarePaise).toBe(0);

    const paidWait = calculateFareBreakdown({
      category: VehicleCategoryCode.AUTO,
      distanceKm: 4,
      durationMinutes: 12,
      waitingMinutes: 7,
    });
    expect(paidWait.waitingFarePaise).toBe(800); // 4 extra minutes * 200 paise
  });

  it('applies 1.85x round-trip pricing discount compared to twice a one-way subtotal', () => {
    const oneWay = calculateFareBreakdown({
      category: VehicleCategoryCode.PRIME,
      distanceKm: 12,
      durationMinutes: 30,
      platformFeePaise: 0,
      taxBps: 0,
    });
    const roundTrip = calculateFareBreakdown({
      category: VehicleCategoryCode.PRIME,
      distanceKm: 12,
      durationMinutes: 30,
      isRoundTrip: true,
      platformFeePaise: 0,
      taxBps: 0,
    });
    expect(roundTrip.totalPaise).toBeLessThan(oneWay.totalPaise * 2);
    expect(roundTrip.totalPaise).toBeGreaterThan(oneWay.totalPaise);
  });

  it('skips promo discount below promoMinFarePaise and caps above promoMaxDiscountPaise', () => {
    const skipped = calculateFareBreakdown({
      category: VehicleCategoryCode.BIKE,
      distanceKm: 2,
      durationMinutes: 5,
      promoDiscountPct: 50,
      promoMinFarePaise: 100_000,
    });
    expect(skipped.discountPaise).toBe(0);

    const capped = calculateFareBreakdown({
      category: VehicleCategoryCode.XL,
      distanceKm: 25,
      durationMinutes: 60,
      promoDiscountPct: 25,
      promoMaxDiscountPaise: 5_000,
      subscriptionDiscountPct: 10,
    });
    expect(capped.discountPaise).toBe(5_000);
    expect(capped.subscriptionDiscountPaise).toBeGreaterThan(0);
    expect(Number.isInteger(capped.totalPaise)).toBe(true);
  });

  it('produces valid integer paise breakdowns for all 9 YATRI vehicle categories', () => {
    for (const category of Object.values(VehicleCategoryCode)) {
      const result = calculateFareBreakdown({
        category,
        distanceKm: 8,
        durationMinutes: 22,
      });
      expect(Number.isInteger(result.totalPaise)).toBe(true);
      expect(result.totalPaise).toBeGreaterThan(0);
      expect(result.cancellationFeeEstimatePaise).toBeGreaterThan(0);
    }
  });
});

describe('@yatri/pricing FareLock cryptographic signing & Pool splitting', () => {
  const secret = 'test-farelock-hmac-secret-minimum-32-chars';

  it('clamps FareLock TTL within configured min/max policy bounds', () => {
    const breakdown = calculateFareBreakdown({
      category: VehicleCategoryCode.MINI,
      distanceKm: 5,
      durationMinutes: 15,
    });
    const baseTime = new Date('2026-12-16T10:00:00Z');

    const tooShort = createFareLockQuote(
      {
        passengerId: 'usr_1',
        category: VehicleCategoryCode.MINI,
        pickup: { lat: 12.9716, lng: 77.5946 },
        destination: { lat: 12.9352, lng: 77.6245 },
        estimatedDistanceKm: 5,
        estimatedDurationMin: 15,
        breakdown,
        ttlSeconds: 5,
        now: baseTime,
      },
      secret,
    );
    expect(tooShort.ttlSeconds).toBe(YATRI_BRAND.fareLockDefaults.minTtlSeconds);

    const tooLong = createFareLockQuote(
      {
        passengerId: 'usr_1',
        category: VehicleCategoryCode.MINI,
        pickup: { lat: 12.9716, lng: 77.5946 },
        destination: { lat: 12.9352, lng: 77.6245 },
        estimatedDistanceKm: 5,
        estimatedDurationMin: 15,
        breakdown,
        ttlSeconds: 99_999,
        now: baseTime,
      },
      secret,
    );
    expect(tooLong.ttlSeconds).toBe(YATRI_BRAND.fareLockDefaults.maxTtlSeconds);
  });

  it('verifies authentic FareLock quote and rejects expiry, passenger mismatch, and category/price tampering', () => {
    const breakdown = calculateFareBreakdown({
      category: VehicleCategoryCode.EV,
      distanceKm: 6,
      durationMinutes: 16,
    });
    const baseTime = new Date('2026-12-16T10:00:00Z');
    const quote = createFareLockQuote(
      {
        passengerId: 'usr_1',
        category: VehicleCategoryCode.EV,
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

    expect(verifyFareLockQuote(quote, 'usr_1', secret, new Date('2026-12-16T10:03:00Z'))).toEqual({
      valid: true,
    });
    expect(
      verifyFareLockQuote(quote, 'usr_1', secret, new Date('2026-12-16T10:03:00.001Z')),
    ).toEqual({
      valid: false,
      reason: 'FareLock quote has expired',
    });
    expect(
      verifyFareLockQuote(quote, 'usr_2', secret, new Date('2026-12-16T10:01:00Z')).valid,
    ).toBe(false);
    expect(
      verifyFareLockQuote(
        { ...quote, category: VehicleCategoryCode.BIKE },
        'usr_1',
        secret,
        new Date('2026-12-16T10:01:00Z'),
      ).valid,
    ).toBe(false);
    expect(
      verifyFareLockQuote(
        { ...quote, breakdown: { ...quote.breakdown, totalPaise: 100 } },
        'usr_1',
        secret,
        new Date('2026-12-16T10:01:00Z'),
      ).valid,
    ).toBe(false);
    expect(
      verifyFareLockQuote(
        { ...quote, signature: 'badhex' },
        'usr_1',
        secret,
        new Date('2026-12-16T10:01:00Z'),
      ).valid,
    ).toBe(false);
    expect(
      verifyFareLockQuote(
        quote,
        'usr_1',
        'wrong-secret-should-reject-hmac-check',
        new Date('2026-12-16T10:01:00Z'),
      ).valid,
    ).toBe(false);
  });

  it('splits Pool fares proportionally across 2 and 3 riders without losing a single paise', () => {
    const twoWay = calculatePoolFareSplit(18500, [6, 4]);
    expect(twoWay).toEqual([11100, 7400]);

    const threeWay = calculatePoolFareSplit(25000, [5, 3, 2]);
    expect(threeWay).toEqual([12500, 7500, 5000]);

    const primeSplit = calculatePoolFareSplit(10003, [7, 5, 3]);
    expect(primeSplit.reduce((a, b) => a + b, 0)).toBe(10003);
  });
});
