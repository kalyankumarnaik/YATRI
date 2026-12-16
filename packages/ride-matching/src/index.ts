import { estimateTravelDurationMinutes, haversineDistanceKm } from '@yatri/geospatial';
import {
  type GeoPoint,
  type PoolCompatibilityResult,
  type SmartMatchCandidate,
  type SmartMatchFactorScores,
  type SmartMatchResult,
  VehicleCategoryCode,
} from '@yatri/types';

export interface SmartMatchWeights {
  proximity: number;
  eta: number;
  acceptance: number;
  workloadFairness: number;
  preference: number;
  reliability: number;
}

export const DEFAULT_SMARTMATCH_WEIGHTS: SmartMatchWeights = {
  proximity: 0.3,
  eta: 0.22,
  acceptance: 0.14,
  workloadFairness: 0.14,
  preference: 0.1,
  reliability: 0.1,
};

export interface SmartMatchRequest {
  pickup: GeoPoint;
  requestedCategory: VehicleCategoryCode;
  requiredSeats: number;
  preferEv?: boolean;
  maxRadiusKm?: number;
  demandLevel?: 'LOW' | 'NORMAL' | 'HIGH';
  excludeDriverIds?: readonly string[];
  weights?: Partial<SmartMatchWeights>;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function scoreCandidate(
  candidate: SmartMatchCandidate,
  req: SmartMatchRequest,
  weights: SmartMatchWeights,
): { totalScore: number; factors: SmartMatchFactorScores } {
  const maxRadius = Math.max(1, req.maxRadiusKm ?? 8);
  const proximityScore = clamp01(1 - candidate.distanceKm / maxRadius);
  const etaScore = clamp01(1 - candidate.etaMinutes / 25);
  const acceptanceScore = clamp01(candidate.acceptanceRate);
  // Drivers with fewer completed rides today receive a fairness boost.
  const workloadFairnessScore = clamp01(1 - candidate.completedRidesToday / 20);
  const preferenceScore =
    (req.preferEv && candidate.isEv ? 0.7 : 0.3) +
    (candidate.category === req.requestedCategory ? 0.3 : 0);
  const reliabilityScore = clamp01((candidate.rating - 3) / 2);

  const factors: SmartMatchFactorScores = {
    proximityScore: Number(proximityScore.toFixed(3)),
    etaScore: Number(etaScore.toFixed(3)),
    acceptanceScore: Number(acceptanceScore.toFixed(3)),
    workloadFairnessScore: Number(workloadFairnessScore.toFixed(3)),
    preferenceScore: Number(clamp01(preferenceScore).toFixed(3)),
    reliabilityScore: Number(reliabilityScore.toFixed(3)),
  };

  const demandBonus = req.demandLevel === 'HIGH' && candidate.acceptanceRate >= 0.85 ? 0.03 : 0;
  const total =
    factors.proximityScore * weights.proximity +
    factors.etaScore * weights.eta +
    factors.acceptanceScore * weights.acceptance +
    factors.workloadFairnessScore * weights.workloadFairness +
    factors.preferenceScore * weights.preference +
    factors.reliabilityScore * weights.reliability +
    demandBonus;

  return { totalScore: Number(total.toFixed(4)), factors };
}

export function rankSmartMatchCandidates(
  candidates: readonly SmartMatchCandidate[],
  req: SmartMatchRequest,
): SmartMatchResult[] {
  const excluded = new Set(req.excludeDriverIds ?? []);
  const maxRadius = req.maxRadiusKm ?? 8;
  const weights: SmartMatchWeights = {
    ...DEFAULT_SMARTMATCH_WEIGHTS,
    ...req.weights,
  };

  const primaryEligible = candidates.filter((c) => {
    if (!c.isAvailable || excluded.has(c.driverId)) return false;
    if (c.capacity < req.requiredSeats) return false;
    if (c.distanceKm > maxRadius) return false;
    if (c.category !== req.requestedCategory) {
      // Allow EV vehicles to fulfill MINI requests when EV is preferred.
      if (!(req.preferEv && req.requestedCategory === VehicleCategoryCode.MINI && c.isEv)) {
        return false;
      }
    }
    return true;
  });

  if (primaryEligible.length > 0) {
    const scored = primaryEligible
      .map((c) => {
        const { totalScore, factors } = scoreCandidate(c, req, weights);
        return { candidate: c, totalScore, factors };
      })
      .sort(
        (a, b) => b.totalScore - a.totalScore || a.candidate.distanceKm - b.candidate.distanceKm,
      );

    return scored.map((entry, idx) => ({
      driverId: entry.candidate.driverId,
      vehicleId: entry.candidate.vehicleId,
      totalScore: entry.totalScore,
      rank: idx + 1,
      estimatedPickupMinutes: entry.candidate.etaMinutes,
      factors: entry.factors,
      usedFallback: false,
      explanation: `Ranked #${idx + 1} (score ${entry.totalScore.toFixed(2)}): ${entry.candidate.distanceKm.toFixed(1)} km away, ~${entry.candidate.etaMinutes} min ETA, ${Math.round(entry.candidate.acceptanceRate * 100)}% acceptance, ${entry.candidate.completedRidesToday} rides today.`,
    }));
  }

  // Deterministic proximity fallback across any available capacity-valid captain
  const fallbackPool = candidates
    .filter(
      (c) =>
        c.isAvailable &&
        !excluded.has(c.driverId) &&
        c.capacity >= req.requiredSeats &&
        c.category === req.requestedCategory,
    )
    .sort((a, b) => a.distanceKm - b.distanceKm || a.etaMinutes - b.etaMinutes);

  return fallbackPool.map((c, idx) => {
    const factors: SmartMatchFactorScores = {
      proximityScore: Number(clamp01(1 - c.distanceKm / 25).toFixed(3)),
      etaScore: Number(clamp01(1 - c.etaMinutes / 40).toFixed(3)),
      acceptanceScore: Number(clamp01(c.acceptanceRate).toFixed(3)),
      workloadFairnessScore: Number(clamp01(1 - c.completedRidesToday / 20).toFixed(3)),
      preferenceScore: c.isEv ? 1 : 0.5,
      reliabilityScore: Number(clamp01((c.rating - 3) / 2).toFixed(3)),
    };
    return {
      driverId: c.driverId,
      vehicleId: c.vehicleId,
      totalScore: factors.proximityScore,
      rank: idx + 1,
      estimatedPickupMinutes: c.etaMinutes,
      factors,
      usedFallback: true,
      explanation: `Deterministic fallback #${idx + 1}: closest available ${c.category} at ${c.distanceKm.toFixed(1)} km.`,
    };
  });
}

export interface PoolRouteSpec {
  pickup: GeoPoint;
  destination: GeoPoint;
  seats: number;
}

/**
 * Evaluates whether a second Pool rider is route-compatible with an active Pool trip.
 * Assumption: urban corridor trips overlap when combined sequential pickup/drop detour stays within maxDetourMinutes.
 */
export function evaluatePoolCompatibility(
  primary: PoolRouteSpec,
  candidate: PoolRouteSpec,
  options: { vehicleCapacity?: number; maxDetourMinutes?: number } = {},
): PoolCompatibilityResult {
  const vehicleCapacity = options.vehicleCapacity ?? 3;
  const maxDetourMinutes = options.maxDetourMinutes ?? 15;

  if (primary.seats + candidate.seats > vehicleCapacity) {
    return {
      compatible: false,
      overlapRatio: 0,
      additionalDetourMinutes: 0,
      sharedDistanceKm: 0,
      passengerFareSplitBps: 5000,
      reason: 'Exceeds vehicle Pool seat capacity',
    };
  }

  const primaryDirectKm = Math.max(0.5, haversineDistanceKm(primary.pickup, primary.destination));
  const candidateDirectKm = Math.max(
    0.5,
    haversineDistanceKm(candidate.pickup, candidate.destination),
  );

  // Combined pooled route: A.pickup -> B.pickup -> A.drop -> B.drop
  const pooledTotalKm =
    haversineDistanceKm(primary.pickup, candidate.pickup) +
    haversineDistanceKm(candidate.pickup, primary.destination) +
    haversineDistanceKm(primary.destination, candidate.destination);

  const detourKm = Math.max(0, pooledTotalKm - (primaryDirectKm + candidateDirectKm * 0.4));
  const additionalDetourMinutes = Math.max(
    0,
    estimateTravelDurationMinutes(pooledTotalKm) - estimateTravelDurationMinutes(primaryDirectKm),
  );

  const sharedDistanceKm = Number(
    Math.max(0, Math.min(primaryDirectKm, candidateDirectKm) - detourKm * 0.5).toFixed(2),
  );
  const overlapRatio = Number(
    clamp01(sharedDistanceKm / Math.max(primaryDirectKm, candidateDirectKm)).toFixed(3),
  );

  const compatible = additionalDetourMinutes <= maxDetourMinutes && overlapRatio >= 0.25;
  const passengerFareSplitBps = Math.round(
    (candidateDirectKm / (primaryDirectKm + candidateDirectKm)) * 10_000,
  );

  return {
    compatible,
    overlapRatio,
    additionalDetourMinutes,
    sharedDistanceKm,
    passengerFareSplitBps,
    reason: compatible
      ? `Compatible Pool corridor (${Math.round(overlapRatio * 100)}% overlap, +${additionalDetourMinutes} min detour)`
      : `Detour (+${additionalDetourMinutes} min) or low corridor overlap (${Math.round(overlapRatio * 100)}%) exceeds limit`,
  };
}
