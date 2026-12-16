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

  it('ranks available drivers with fairness, reliability, and explainability while skipping offline ones', () => {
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

  it('exposes excludeDriverIds to support timeout reassignment rotation', () => {
    const results = rankSmartMatchCandidates(candidates, {
      pickup,
      requestedCategory: VehicleCategoryCode.EV,
      requiredSeats: 1,
      excludeDriverIds: ['drv-fair'],
      maxRadiusKm: 5,
    });
    expect(results).toHaveLength(1);
    expect(results[0]!.driverId).toBe('drv-busy');
  });

  it('allows EV vehicles to match MINI requests when preferEv=true', () => {
    const results = rankSmartMatchCandidates(candidates, {
      pickup,
      requestedCategory: VehicleCategoryCode.MINI,
      requiredSeats: 1,
      preferEv: true,
      maxRadiusKm: 5,
    });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]!.usedFallback).toBe(false);
  });

  it('applies HIGH demand acceptance reliability boost cleanly', () => {
    const highDemand = rankSmartMatchCandidates(candidates, {
      pickup,
      requestedCategory: VehicleCategoryCode.EV,
      requiredSeats: 1,
      demandLevel: 'HIGH',
      maxRadiusKm: 5,
    });
    const normalDemand = rankSmartMatchCandidates(candidates, {
      pickup,
      requestedCategory: VehicleCategoryCode.EV,
      requiredSeats: 1,
      demandLevel: 'NORMAL',
      maxRadiusKm: 5,
    });
    expect(highDemand[0]!.totalScore).toBeGreaterThan(normalDemand[0]!.totalScore);
  });

  it('filters out insufficient seat capacity and falls back deterministically when needed', () => {
    const smallVehicle: SmartMatchCandidate = {
      ...candidates[1]!,
      driverId: 'drv-small',
      capacity: 2,
    };
    const bigDistant: SmartMatchCandidate = {
      ...candidates[1]!,
      driverId: 'drv-distant',
      capacity: 4,
      distanceKm: 14,
      etaMinutes: 28,
    };
    const results = rankSmartMatchCandidates([smallVehicle, bigDistant], {
      pickup,
      requestedCategory: VehicleCategoryCode.EV,
      requiredSeats: 4,
      maxRadiusKm: 4,
    });

    expect(results).toHaveLength(1);
    expect(results[0]!.usedFallback).toBe(true);
    expect(results[0]!.driverId).toBe('drv-distant');
  });

  it('evaluates Pool compatibility along corridor and rejects seat overflow or opposing direction', () => {
    const corridor = evaluatePoolCompatibility(
      {
        pickup: { lat: 12.9716, lng: 77.5946 },
        destination: { lat: 12.9352, lng: 77.6245 },
        seats: 1,
      },
      {
        pickup: { lat: 12.968, lng: 77.602 },
        destination: { lat: 12.93, lng: 77.63 },
        seats: 1,
      },
      { vehicleCapacity: 3, maxDetourMinutes: 15 },
    );
    expect(corridor.compatible).toBe(true);
    expect(corridor.overlapRatio).toBeGreaterThanOrEqual(0.25);

    const overflow = evaluatePoolCompatibility(
      { pickup: { lat: 12.97, lng: 77.59 }, destination: { lat: 12.93, lng: 77.62 }, seats: 2 },
      { pickup: { lat: 12.96, lng: 77.6 }, destination: { lat: 12.93, lng: 77.63 }, seats: 2 },
      { vehicleCapacity: 3 },
    );
    expect(overflow.compatible).toBe(false);
    expect(overflow.reason).toContain('capacity');

    const opposite = evaluatePoolCompatibility(
      { pickup: { lat: 12.97, lng: 77.59 }, destination: { lat: 12.93, lng: 77.62 }, seats: 1 },
      { pickup: { lat: 13.09, lng: 77.5 }, destination: { lat: 13.15, lng: 77.45 }, seats: 1 },
      { vehicleCapacity: 3, maxDetourMinutes: 10 },
    );
    expect(opposite.compatible).toBe(false);
  });
});
