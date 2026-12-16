import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { calculateFareBreakdown } from '@yatri/pricing';
import { estimateTravelDurationMinutes, haversineDistanceKm } from '@yatri/geospatial';
import { evaluatePoolCompatibility } from '@yatri/ride-matching';
import { type GeoPoint, VehicleCategoryCode } from '@yatri/types';
import { multiplyByBps } from '@yatri/utils';

export interface PoolParticipant {
  userId: string;
  maskedName: string;
  pickup: GeoPoint;
  destination: GeoPoint;
  seats: number;
  fareSharePaise: number;
  status: 'JOINED' | 'LEFT';
}

export interface PoolGroupRecord {
  id: string;
  primaryPickup: GeoPoint;
  primaryDestination: GeoPoint;
  vehicleCapacity: number;
  occupiedSeats: number;
  baseSoloTotalPaise: number;
  participants: PoolParticipant[];
  compatibilityNote: string;
  createdAtIso: string;
}

@Injectable()
export class PoolService {
  private readonly pools = new Map<string, PoolGroupRecord>();

  createPool(
    userId: string,
    input: {
      pickup: GeoPoint;
      destination: GeoPoint;
      seats?: number;
      maskedName?: string;
    },
  ): PoolGroupRecord {
    const seats = input.seats ?? 1;
    if (seats < 1 || seats > 2) {
      throw new BadRequestException('Primary pool host may reserve 1 or 2 seats');
    }

    const distKm = Math.max(1.5, haversineDistanceKm(input.pickup, input.destination));
    const durMin = estimateTravelDurationMinutes(distKm);
    const fare = calculateFareBreakdown({
      category: VehicleCategoryCode.POOL,
      distanceKm: distKm,
      durationMinutes: durMin,
    });

    const pool: PoolGroupRecord = {
      id: `pool_${randomUUID()}`,
      primaryPickup: input.pickup,
      primaryDestination: input.destination,
      vehicleCapacity: 3,
      occupiedSeats: seats,
      baseSoloTotalPaise: fare.totalPaise,
      participants: [
        {
          userId,
          maskedName: input.maskedName ?? `Rider-${userId.slice(-4)}`,
          pickup: input.pickup,
          destination: input.destination,
          seats,
          fareSharePaise: fare.totalPaise,
          status: 'JOINED',
        },
      ],
      compatibilityNote: 'Pool corridor open for matching riders within 15 min detour limit.',
      createdAtIso: new Date().toISOString(),
    };

    this.pools.set(pool.id, pool);
    return pool;
  }

  listOpenPools(): PoolGroupRecord[] {
    return [...this.pools.values()].filter((p) => p.occupiedSeats < p.vehicleCapacity);
  }

  joinPool(
    poolId: string,
    userId: string,
    input: { pickup: GeoPoint; destination: GeoPoint; seats?: number; maskedName?: string },
  ) {
    const pool = this.pools.get(poolId);
    if (!pool) {
      throw new NotFoundException('Pool group not found');
    }
    const seats = input.seats ?? 1;
    if (pool.participants.some((p) => p.userId === userId && p.status === 'JOINED')) {
      return { pool, compatibility: { compatible: true, reason: 'Already joined' } };
    }

    const compat = evaluatePoolCompatibility(
      {
        pickup: pool.primaryPickup,
        destination: pool.primaryDestination,
        seats: pool.occupiedSeats,
      },
      {
        pickup: input.pickup,
        destination: input.destination,
        seats,
      },
      { vehicleCapacity: pool.vehicleCapacity, maxDetourMinutes: 15 },
    );

    if (!compat.compatible) {
      throw new BadRequestException({
        code: 'POOL_INCOMPATIBLE_ROUTE',
        message: compat.reason,
        details: compat,
      });
    }

    const joinerSharePaise = Math.max(
      2500,
      multiplyByBps(
        pool.baseSoloTotalPaise,
        Math.min(7000, Math.max(3500, compat.passengerFareSplitBps)),
      ),
    );
    const primarySharePaise = Math.max(2500, multiplyByBps(pool.baseSoloTotalPaise, 6500));

    if (pool.participants[0]) {
      pool.participants[0].fareSharePaise = primarySharePaise;
    }

    pool.occupiedSeats += seats;
    pool.participants.push({
      userId,
      maskedName: input.maskedName ?? `Rider-${userId.slice(-4)}`,
      pickup: input.pickup,
      destination: input.destination,
      seats,
      fareSharePaise: joinerSharePaise,
      status: 'JOINED',
    });
    pool.compatibilityNote = compat.reason;

    return {
      pool: this.sanitizeForPrivacy(pool, userId),
      compatibility: compat,
    };
  }

  leavePool(poolId: string, userId: string): PoolGroupRecord {
    const pool = this.pools.get(poolId);
    if (!pool) {
      throw new NotFoundException('Pool group not found');
    }
    const participant = pool.participants.find((p) => p.userId === userId && p.status === 'JOINED');
    if (!participant) {
      throw new NotFoundException('Caller is not active in this pool');
    }

    participant.status = 'LEFT';
    pool.occupiedSeats = Math.max(0, pool.occupiedSeats - participant.seats);

    // Recalculate remaining rider fare split transparently
    const remaining = pool.participants.filter((p) => p.status === 'JOINED');
    if (remaining.length === 1 && remaining[0]) {
      remaining[0].fareSharePaise = pool.baseSoloTotalPaise;
    }
    return this.sanitizeForPrivacy(pool, userId);
  }

  private sanitizeForPrivacy(pool: PoolGroupRecord, viewerId: string): PoolGroupRecord {
    return {
      ...pool,
      participants: pool.participants.map((p) => ({
        ...p,
        userId: p.userId === viewerId ? p.userId : 'redacted-copax',
      })),
    };
  }
}
