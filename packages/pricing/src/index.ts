import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { VEHICLE_CATEGORIES, YATRI_BRAND } from '@yatri/config';
import type { FareBreakdown, FareLockQuote, GeoPoint, VehicleCategoryCode } from '@yatri/types';
import { addSecondsIso, isIsoExpired, multiplyByBps, splitPaiseByWeights } from '@yatri/utils';

export interface FareCalculationInput {
  category: VehicleCategoryCode;
  distanceKm: number;
  durationMinutes: number;
  waitingMinutes?: number;
  demandMultiplierBps?: number;
  maxSurgeBps?: number;
  isRoundTrip?: boolean;
  promoDiscountPct?: number;
  promoMaxDiscountPaise?: number;
  promoMinFarePaise?: number;
  subscriptionDiscountPct?: number;
  platformFeePaise?: number;
  taxBps?: number;
}

export function clampSurgeBps(
  requestedBps = 10_000,
  maxSurgeBps: number = YATRI_BRAND.fareLockDefaults.maxSurgeMultiplierBps,
): number {
  const safeMax = Math.max(10_000, Math.min(maxSurgeBps, 30_000));
  return Math.max(10_000, Math.min(Math.round(requestedBps), safeMax));
}

export function calculateFareBreakdown(input: FareCalculationInput): FareBreakdown {
  const cfg = VEHICLE_CATEGORIES[input.category];
  const distanceMeters = Math.max(0, Math.round(input.distanceKm * 1000));
  const durationMinutes = Math.max(1, Math.round(input.durationMinutes));
  const extraWaitMin = Math.max(0, Math.round((input.waitingMinutes ?? 0) - 3));

  const baseFarePaise = cfg.baseFarePaise;
  const distanceFarePaise = Math.round((distanceMeters * cfg.perKmPaise) / 1000);
  const durationFarePaise = durationMinutes * cfg.perMinutePaise;
  const waitingFarePaise = extraWaitMin * 200;

  let rawSubtotal = baseFarePaise + distanceFarePaise + durationFarePaise + waitingFarePaise;
  if (input.isRoundTrip) {
    rawSubtotal = multiplyByBps(rawSubtotal, 18_500); // 1.85x return leg discount
  }
  const flooredSubtotal = Math.max(cfg.minimumFarePaise, rawSubtotal);

  const surgeMultiplierBps = clampSurgeBps(input.demandMultiplierBps, input.maxSurgeBps);
  const surgedSubtotal = multiplyByBps(flooredSubtotal, surgeMultiplierBps);
  const surgeAmountPaise = Math.max(0, surgedSubtotal - flooredSubtotal);

  const platformFeePaise = input.platformFeePaise ?? 500;

  let discountPaise = 0;
  if (
    input.promoDiscountPct &&
    input.promoDiscountPct > 0 &&
    surgedSubtotal >= (input.promoMinFarePaise ?? 0)
  ) {
    const rawPromo = multiplyByBps(surgedSubtotal, input.promoDiscountPct * 100);
    discountPaise = Math.min(rawPromo, input.promoMaxDiscountPaise ?? rawPromo);
  }

  let subscriptionDiscountPaise = 0;
  if (input.subscriptionDiscountPct && input.subscriptionDiscountPct > 0) {
    const remainingAfterPromo = Math.max(0, surgedSubtotal - discountPaise);
    subscriptionDiscountPaise = multiplyByBps(
      remainingAfterPromo,
      input.subscriptionDiscountPct * 100,
    );
  }

  const netFareBeforeTax = Math.max(
    0,
    surgedSubtotal - discountPaise - subscriptionDiscountPaise + platformFeePaise,
  );
  const taxBps = input.taxBps ?? 500; // 5% GST
  const taxPaise = multiplyByBps(netFareBeforeTax, taxBps);
  const totalPaise = netFareBeforeTax + taxPaise;

  return {
    currency: 'INR',
    baseFarePaise,
    distanceFarePaise,
    durationFarePaise,
    waitingFarePaise,
    surgeMultiplierBps,
    surgeAmountPaise,
    platformFeePaise,
    taxPaise,
    discountPaise,
    subscriptionDiscountPaise,
    totalPaise,
    cancellationFeeEstimatePaise: cfg.cancellationFeePaise,
  };
}

function signQuotePayload(
  payload: {
    quoteId: string;
    passengerId: string;
    category: VehicleCategoryCode;
    totalPaise: number;
    expiresAtIso: string;
  },
  secret: string,
): string {
  const canonical = `${payload.quoteId}|${payload.passengerId}|${payload.category}|${payload.totalPaise}|${payload.expiresAtIso}`;
  return createHmac('sha256', secret).update(canonical).digest('hex');
}

export function createFareLockQuote(
  params: {
    passengerId: string;
    category: VehicleCategoryCode;
    pickup: GeoPoint;
    destination: GeoPoint;
    estimatedDistanceKm: number;
    estimatedDurationMin: number;
    breakdown: FareBreakdown;
    ttlSeconds?: number;
    now?: Date;
  },
  hmacSecret: string,
): FareLockQuote {
  const now = params.now ?? new Date();
  const ttlSeconds = Math.max(
    YATRI_BRAND.fareLockDefaults.minTtlSeconds,
    Math.min(
      params.ttlSeconds ?? YATRI_BRAND.fareLockDefaults.defaultTtlSeconds,
      YATRI_BRAND.fareLockDefaults.maxTtlSeconds,
    ),
  );
  const quoteId = `flq_${randomUUID()}`;
  const lockedAtIso = now.toISOString();
  const expiresAtIso = addSecondsIso(now, ttlSeconds);
  const signature = signQuotePayload(
    {
      quoteId,
      passengerId: params.passengerId,
      category: params.category,
      totalPaise: params.breakdown.totalPaise,
      expiresAtIso,
    },
    hmacSecret,
  );

  return {
    quoteId,
    passengerId: params.passengerId,
    category: params.category,
    pickup: params.pickup,
    destination: params.destination,
    estimatedDistanceKm: params.estimatedDistanceKm,
    estimatedDurationMin: params.estimatedDurationMin,
    breakdown: params.breakdown,
    lockedAtIso,
    expiresAtIso,
    ttlSeconds,
    signature,
    adjustmentNotice:
      'Locked fare applies for the quoted route and expiry window. Destination edits, added stops, or waiting time beyond 3 minutes trigger transparent recalculation.',
  };
}

export function verifyFareLockQuote(
  quote: FareLockQuote,
  passengerId: string,
  hmacSecret: string,
  now: Date = new Date(),
): { valid: true } | { valid: false; reason: string } {
  if (quote.passengerId !== passengerId) {
    return { valid: false, reason: 'Quote does not belong to this passenger' };
  }
  if (isIsoExpired(quote.expiresAtIso, now)) {
    return { valid: false, reason: 'FareLock quote has expired' };
  }
  const expectedSig = signQuotePayload(
    {
      quoteId: quote.quoteId,
      passengerId: quote.passengerId,
      category: quote.category,
      totalPaise: quote.breakdown.totalPaise,
      expiresAtIso: quote.expiresAtIso,
    },
    hmacSecret,
  );
  const a = Buffer.from(expectedSig, 'hex');
  const b = Buffer.from(quote.signature, 'hex');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { valid: false, reason: 'FareLock signature verification failed' };
  }
  return { valid: true };
}

export function calculatePoolFareSplit(
  totalPoolFarePaise: number,
  passengerDistanceWeights: readonly number[],
): number[] {
  return splitPaiseByWeights(totalPoolFarePaise, passengerDistanceWeights);
}
