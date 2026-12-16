import { describe, expect, it } from 'vitest';
import { type SmartMatchCandidate, VehicleCategoryCode } from '@yatri/types';
import { evaluatePoolCompatibility, rankSmartMatchCandidates } from '../index.js';

describe('@yatri/ride-matching SmartMatch & Pool', () => {
  const pickup = { lat: 12.9716, lng: 77.5946 };

  const candidates: SmartMatchCandidate[] = [
    {
      driverId: 'drv-busy',
      vehicleId: 'veh-1',
      category: VehicleCategoryCode.EV,
      location: { lat: 12.972, lng: 77.595 },
      distanceKm: 0.6,
      etaMinutes: 3,
      acceptanceRate: 0.6,
      completedRidesToday: 18,
      rating: 4.5,
      capacity: 4,
      isAvailable: true,
      isEv: true,
      supportsPool: true,
    },
    {
      driverId: 'drv-fair',
      vehicleId: 'veh-2',
      category: VehicleCategoryCode.EV,
      location: { lat: 12.973, lng: 77.597 },
      distanceKm: 0.8,
      etaMinutes: 4,
      acceptanceRate: 0.96,
      completedRidesToday: 2,
      rating: 4.95,
      capacity: 4,
      isAvailable: true,
      isEv: true,
      supportsPool: true,
    },
    {
      driverId: 'drv-offline',
      vehicleId: 'veh-3',
      category: VehicleCategoryCode.EV,
      location: pickup,
      distanceKm: 0.1,
      etaMinutes: 1,
      acceptanceRate: 1,
      completedRidesToday: 0,
      rating: 5,
      capacity: 4,
      isAvailable: false,
      isEv: true,
      supportsPool: false,
    },
  ];

  it('ranks available drivers with fairness, reliability, and explainability while skipping unavailable ones', () => {
    const results = rankSmartMatchCandidates(candidates, {
      pickup,
      requestedCategory: VehicleCategoryCode.EV,
      requiredSeats: 1,
      preferEv: true,
      maxRadiusKm: 5,
    });

    expect(results).toHaveLength(2);
    expect(results[0]!.driverId).toBe('drv-fair');
    expect(results[0]!.usedFallback).toBe(false);
    expect(results[0]!.explanation).toContain('Ranked #1');
  });

  it('uses deterministic proximity fallback when primary radius filters exclude distant drivers', () => {
    const distant: SmartMatchCandidate = {
      ...candidates[1]!,
      driverId: 'drv-distant',
      distanceKm: 14,
      etaMinutes: 28,
    };
    const results = rankSmartMatchCandidates([distant], {
      pickup,
      requestedCategory: VehicleCategoryCode.EV,
      requiredSeats: 1,
      maxRadiusKm: 4,
    });

    expect(results).toHaveLength(1);
    expect(results[0]!.usedFallback).toBe(true);
    expect(results[0]!.driverId).toBe('drv-distant');
  });

  it('evaluates Pool corridor compatibility, detour bounds, and seat limits', () => {
    const compatible = evaluatePoolCompatibility(
      {
        pickup: { lat: 12.9756, lng: 77.6066 },
        destination: { lat: 12.9352, lng: 77.6245 },
        seats: 1,
      },
      {
        pickup: { lat: 12.968, lng: 77.61 },
        destination: { lat: 12.938, lng: 77.626 },
        seats: 1,
      },
    );
    expect(compatible.compatible).toBe(true);
    expect(compatible.overlapRatio).toBeGreaterThan(0.25);

    const overCap = evaluatePoolCompatibility(
      { pickup, destination: { lat: 12.9352, lng: 77.6245 }, seats: 2 },
      { pickup, destination: { lat: 12.9352, lng: 77.6245 }, seats: 2 },
      { vehicleCapacity: 3 },
    );
    expect(overCap.compatible).toBe(false);
  });
});
