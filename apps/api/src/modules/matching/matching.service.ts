import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { haversineDistanceKm } from '@yatri/geospatial';
import { rankSmartMatchCandidates } from '@yatri/ride-matching';
import { RideStatus, type SmartMatchCandidate, VehicleCategoryCode } from '@yatri/types';
import { LocationsService } from '../locations/locations.service';
import { RidesService } from '../rides/rides.service';
import type { RideRecord } from '../rides/rides.types';
import type { DispatchOffer, DispatchSummary } from './matching.types';

const TERMINAL_LOCK_RELEASED_STATUSES = new Set<RideStatus>([
  RideStatus.COMPLETED,
  RideStatus.CANCELLED,
  RideStatus.EXPIRED,
  RideStatus.NO_DRIVER_AVAILABLE,
]);

export interface DispatchRideInput {
  rideId: string;
  preferEv?: boolean;
  autoAssign?: boolean;
  timeoutSeconds?: number;
  maxRadiusKm?: number;
  demandLevel?: 'LOW' | 'NORMAL' | 'HIGH';
  excludeDriverIds?: string[];
  candidates?: SmartMatchCandidate[];
}

export interface AcceptOfferInput {
  rideId: string;
  driverId: string;
  vehicleId?: string;
}

export interface RejectOfferInput {
  rideId: string;
  driverId: string;
  reason?: string;
}

export interface ReassignRideInput {
  rideId: string;
  timedOutDriverId?: string;
  autoAssign?: boolean;
  reason?: string;
}

@Injectable()
export class MatchingService {
  /** Atomic in-memory lock preventing one driver from holding two incompatible active rides. */
  private readonly driverLocks = new Map<string, string>();
  private readonly rideOffers = new Map<string, DispatchOffer[]>();
  private readonly excludedDriversByRide = new Map<string, Set<string>>();

  constructor(
    private readonly ridesService: RidesService,
    private readonly locationsService: LocationsService,
  ) {}

  private isRideStillLockingDriver(rideId: string): boolean {
    try {
      const ride = this.ridesService.getRideOrThrow(rideId);
      return (
        !TERMINAL_LOCK_RELEASED_STATUSES.has(ride.status) && ride.status !== RideStatus.MATCHING
      );
    } catch {
      return false;
    }
  }

  getActiveDriverLock(driverId: string): string | null {
    const lockedRideId = this.driverLocks.get(driverId);
    if (!lockedRideId) return null;
    if (!this.isRideStillLockingDriver(lockedRideId)) {
      this.driverLocks.delete(driverId);
      return null;
    }
    return lockedRideId;
  }

  private acquireDriverLock(driverId: string, rideId: string): void {
    const existingRideId = this.getActiveDriverLock(driverId);
    if (existingRideId && existingRideId !== rideId) {
      throw new ConflictException({
        code: 'DRIVER_CONCURRENT_BOOKING_CONFLICT',
        message: `Driver ${driverId} is already assigned to active ride ${existingRideId}`,
        details: { driverId, existingRideId, requestedRideId: rideId },
      });
    }
    this.driverLocks.set(driverId, rideId);
  }

  releaseDriverLock(driverId: string, rideId?: string): void {
    const existing = this.driverLocks.get(driverId);
    if (!existing) return;
    if (!rideId || existing === rideId) {
      this.driverLocks.delete(driverId);
    }
  }

  private async buildCandidatePool(ride: RideRecord): Promise<SmartMatchCandidate[]> {
    const nearby = await this.locationsService.findNearbyDrivers(
      ride.pickup.lat,
      ride.pickup.lng,
      8,
    );
    const categoryMeta = VEHICLE_CATEGORIES[ride.category];
    const defaultCap = categoryMeta?.capacity ?? 4;

    const mapped: SmartMatchCandidate[] = nearby.map((d, index) => {
      const distanceKm = haversineDistanceKm(ride.pickup, { lat: d.lat, lng: d.lng });
      return {
        driverId: d.driverId,
        vehicleId: `sim-veh-${d.driverId}-${ride.category.toLowerCase()}`,
        category: ride.category,
        location: { lat: d.lat, lng: d.lng },
        distanceKm: Number(distanceKm.toFixed(2)),
        etaMinutes: Math.max(2, Math.round(distanceKm * 3.2 + 2)),
        acceptanceRate: index === 0 ? 0.94 : 0.87,
        completedRidesToday: index === 0 ? 5 : 9,
        rating: d.rating,
        capacity: Math.max(defaultCap, ride.passengerSeats),
        isAvailable: this.getActiveDriverLock(d.driverId) === null,
        isEv: ride.category === VehicleCategoryCode.EV || index === 1,
        supportsPool:
          ride.category === VehicleCategoryCode.POOL || ride.category === VehicleCategoryCode.MINI,
      };
    });

    // Add a 3rd deterministic simulated captain for robust reassignment testing when < 3 exist.
    if (mapped.length < 3) {
      const thirdDriverId = 'sim-drv-3';
      const lat = Number((ride.pickup.lat + 0.0085).toFixed(6));
      const lng = Number((ride.pickup.lng - 0.0062).toFixed(6));
      const distanceKm = haversineDistanceKm(ride.pickup, { lat, lng });
      mapped.push({
        driverId: thirdDriverId,
        vehicleId: `sim-veh-${thirdDriverId}-${ride.category.toLowerCase()}`,
        category: ride.category,
        location: { lat, lng },
        distanceKm: Number(distanceKm.toFixed(2)),
        etaMinutes: Math.max(3, Math.round(distanceKm * 3.5 + 2)),
        acceptanceRate: 0.82,
        completedRidesToday: 2,
        rating: 4.75,
        capacity: Math.max(defaultCap, ride.passengerSeats),
        isAvailable: this.getActiveDriverLock(thirdDriverId) === null,
        isEv: ride.category === VehicleCategoryCode.EV,
        supportsPool: ride.category === VehicleCategoryCode.POOL,
      });
    }

    return mapped;
  }

  async dispatchRide(input: DispatchRideInput): Promise<DispatchSummary> {
    let ride = this.ridesService.getRideOrThrow(input.rideId);
    if (ride.status === RideStatus.REQUESTED || ride.status === RideStatus.NO_DRIVER_AVAILABLE) {
      ride = this.ridesService.transitionStatus(
        ride.id,
        RideStatus.MATCHING,
        'system:smartmatch',
        'SmartMatch candidate search initiated',
      );
    } else if (ride.status !== RideStatus.MATCHING) {
      throw new BadRequestException({
        code: 'RIDE_NOT_DISPATCHABLE',
        message: `Ride ${ride.id} cannot be dispatched while in status ${ride.status}`,
      });
    }

    const excluded = this.excludedDriversByRide.get(ride.id) ?? new Set<string>();
    for (const d of input.excludeDriverIds ?? []) {
      excluded.add(d);
    }
    this.excludedDriversByRide.set(ride.id, excluded);

    const rawCandidates =
      input.candidates && input.candidates.length > 0
        ? input.candidates
        : await this.buildCandidatePool(ride);

    // Filter out drivers locked onto another concurrent ride
    const concurrencySafeCandidates = rawCandidates.map((c) => {
      const activeLock = this.getActiveDriverLock(c.driverId);
      return {
        ...c,
        isAvailable: c.isAvailable && (!activeLock || activeLock === ride.id),
      };
    });

    const ranked = rankSmartMatchCandidates(concurrencySafeCandidates, {
      pickup: ride.pickup,
      requestedCategory: ride.category,
      requiredSeats: ride.passengerSeats,
      preferEv: input.preferEv,
      maxRadiusKm: input.maxRadiusKm ?? 8,
      demandLevel: input.demandLevel ?? 'NORMAL',
      excludeDriverIds: [...excluded],
    });

    if (ranked.length === 0) {
      ride = this.ridesService.transitionStatus(
        ride.id,
        RideStatus.NO_DRIVER_AVAILABLE,
        'system:smartmatch',
        'No eligible captains available after SmartMatch and fallback evaluation',
      );
      return {
        rideId: ride.id,
        rideStatus: ride.status,
        assignedDriverId: null,
        activeOffer: null,
        offers: this.rideOffers.get(ride.id) ?? [],
        excludedDriverIds: [...excluded],
      };
    }

    const now = Date.now();
    const ttlMs = Math.max(10, Math.min(180, input.timeoutSeconds ?? 30)) * 1000;
    const previousOffers = (this.rideOffers.get(ride.id) ?? []).map((o) =>
      o.status === 'PENDING' ? { ...o, status: 'SUPERSEDED' as const } : o,
    );

    const newOffers: DispatchOffer[] = ranked.slice(0, 3).map((r, idx) => ({
      offerId: `offer-${randomUUID()}`,
      rideId: ride.id,
      driverId: r.driverId,
      vehicleId: r.vehicleId,
      rank: r.rank,
      score: r.totalScore,
      estimatedPickupMinutes: r.estimatedPickupMinutes,
      factors: r.factors,
      usedFallback: r.usedFallback,
      explanation: r.explanation,
      status: idx === 0 ? 'PENDING' : 'SUPERSEDED',
      createdAtIso: new Date(now).toISOString(),
      expiresAtIso: new Date(now + ttlMs).toISOString(),
    }));

    this.rideOffers.set(ride.id, [...previousOffers, ...newOffers]);

    const activeOffer = newOffers[0] ?? null;
    if (input.autoAssign && activeOffer) {
      this.acquireDriverLock(activeOffer.driverId, ride.id);
      activeOffer.status = 'ACCEPTED';
      activeOffer.respondedAtIso = new Date().toISOString();
      ride = this.ridesService.assignDriver(ride.id, activeOffer.driverId, activeOffer.vehicleId);
    }

    return {
      rideId: ride.id,
      rideStatus: ride.status,
      assignedDriverId: ride.driverId ?? null,
      activeOffer,
      offers: this.rideOffers.get(ride.id) ?? [],
      excludedDriverIds: [...excluded],
    };
  }

  acceptOffer(input: AcceptOfferInput): DispatchSummary {
    let ride = this.ridesService.getRideOrThrow(input.rideId);
    if (ride.status === RideStatus.DRIVER_ASSIGNED && ride.driverId === input.driverId) {
      return this.getMatchingSnapshot(ride.id);
    }
    if (ride.status !== RideStatus.MATCHING && ride.status !== RideStatus.REQUESTED) {
      throw new ConflictException({
        code: 'RIDE_ALREADY_CLAIMED',
        message: `Ride ${ride.id} cannot be accepted in status ${ride.status}`,
      });
    }
    if (ride.status === RideStatus.REQUESTED) {
      ride = this.ridesService.transitionStatus(
        ride.id,
        RideStatus.MATCHING,
        input.driverId,
        'Entered matching pool upon captain acceptance',
      );
    }

    // Atomic concurrency lock prevents double-booking the captain
    this.acquireDriverLock(input.driverId, ride.id);

    const offers = this.rideOffers.get(ride.id) ?? [];
    const matchingOffer = offers.find(
      (o) => o.driverId === input.driverId && o.status === 'PENDING',
    );
    const vehicleId =
      input.vehicleId ??
      matchingOffer?.vehicleId ??
      `sim-veh-${input.driverId}-${ride.category.toLowerCase()}`;

    if (matchingOffer) {
      matchingOffer.status = 'ACCEPTED';
      matchingOffer.respondedAtIso = new Date().toISOString();
    } else {
      const nowIso = new Date().toISOString();
      offers.push({
        offerId: `offer-${randomUUID()}`,
        rideId: ride.id,
        driverId: input.driverId,
        vehicleId,
        rank: 1,
        score: 0.9,
        estimatedPickupMinutes: 4,
        factors: {
          proximityScore: 0.9,
          etaScore: 0.9,
          acceptanceScore: 0.9,
          workloadFairnessScore: 0.9,
          preferenceScore: 0.9,
          reliabilityScore: 0.9,
        },
        usedFallback: false,
        explanation: 'Direct captain claim verified without concurrent ride conflict.',
        status: 'ACCEPTED',
        createdAtIso: nowIso,
        expiresAtIso: nowIso,
        respondedAtIso: nowIso,
      });
      this.rideOffers.set(ride.id, offers);
    }

    ride = this.ridesService.assignDriver(ride.id, input.driverId, vehicleId);
    const excluded = this.excludedDriversByRide.get(ride.id) ?? new Set<string>();

    return {
      rideId: ride.id,
      rideStatus: ride.status,
      assignedDriverId: ride.driverId ?? null,
      activeOffer: matchingOffer ?? offers[offers.length - 1] ?? null,
      offers,
      excludedDriverIds: [...excluded],
      lockOwnerRideId: this.getActiveDriverLock(input.driverId),
    };
  }

  async rejectOffer(input: RejectOfferInput): Promise<DispatchSummary> {
    const ride = this.ridesService.getRideOrThrow(input.rideId);
    const excluded = this.excludedDriversByRide.get(ride.id) ?? new Set<string>();
    excluded.add(input.driverId);
    this.excludedDriversByRide.set(ride.id, excluded);

    const offers = this.rideOffers.get(ride.id) ?? [];
    for (const offer of offers) {
      if (offer.driverId === input.driverId && offer.status === 'PENDING') {
        offer.status = 'REJECTED';
        offer.respondedAtIso = new Date().toISOString();
      }
    }

    this.releaseDriverLock(input.driverId, ride.id);

    if (ride.status === RideStatus.DRIVER_ASSIGNED && ride.driverId === input.driverId) {
      this.ridesService.transitionStatus(
        ride.id,
        RideStatus.MATCHING,
        input.driverId,
        input.reason ?? 'Captain declined assigned ride; triggering reassignment',
      );
    }

    return this.dispatchRide({
      rideId: ride.id,
      autoAssign: false,
    });
  }

  async handleTimeoutAndReassign(input: ReassignRideInput): Promise<DispatchSummary> {
    const ride = this.ridesService.getRideOrThrow(input.rideId);
    const excluded = this.excludedDriversByRide.get(ride.id) ?? new Set<string>();
    const targetDriver = input.timedOutDriverId ?? ride.driverId ?? undefined;

    if (targetDriver) {
      excluded.add(targetDriver);
      this.excludedDriversByRide.set(ride.id, excluded);
      this.releaseDriverLock(targetDriver, ride.id);
    }

    const offers = this.rideOffers.get(ride.id) ?? [];
    for (const offer of offers) {
      if (
        (offer.status === 'PENDING' || offer.status === 'ACCEPTED') &&
        (!targetDriver || offer.driverId === targetDriver)
      ) {
        offer.status = 'TIMEOUT';
        offer.respondedAtIso = new Date().toISOString();
      }
    }

    if (ride.status === RideStatus.DRIVER_ASSIGNED) {
      this.ridesService.transitionStatus(
        ride.id,
        RideStatus.MATCHING,
        'system:smartmatch',
        input.reason ?? 'Driver request timed out; automatic SmartMatch reassignment initiated',
      );
    }

    return this.dispatchRide({
      rideId: ride.id,
      autoAssign: input.autoAssign ?? false,
    });
  }

  getMatchingSnapshot(rideId: string): DispatchSummary {
    const ride = this.ridesService.getRideOrThrow(rideId);
    const offers = this.rideOffers.get(ride.id) ?? [];
    const excluded = this.excludedDriversByRide.get(ride.id) ?? new Set<string>();
    const activeOffer =
      [...offers].reverse().find((o) => o.status === 'ACCEPTED' || o.status === 'PENDING') ?? null;

    return {
      rideId: ride.id,
      rideStatus: ride.status,
      assignedDriverId: ride.driverId ?? null,
      activeOffer,
      offers,
      excludedDriverIds: [...excluded],
      lockOwnerRideId: ride.driverId ? this.getActiveDriverLock(ride.driverId) : null,
    };
  }
}
