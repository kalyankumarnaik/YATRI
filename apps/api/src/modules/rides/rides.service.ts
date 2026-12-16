import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { computeRouteDistanceKm, estimateTravelDurationMinutes } from '@yatri/geospatial';
import { calculateFareBreakdown } from '@yatri/pricing';
import {
  type GeoPoint,
  isActiveRideStatus,
  type PaymentMethod,
  RideStatus,
  UserRole,
  type VehicleCategoryCode,
} from '@yatri/types';
import { generateNumericOtp, verifyOtpConstantTime } from '@yatri/utils';
import { PrismaService } from '../../common/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { assertValidRideTransition, computeCancellationFeePaise } from './ride-state-machine';
import type { RideRecord } from './rides.types';

@Injectable()
export class RidesService {
  private readonly memRides = new Map<string, RideRecord>();
  private readonly memIdempotency = new Map<string, string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly pricingService: PricingService,
  ) {}

  async createRide(
    passengerId: string,
    input: {
      pickup: GeoPoint;
      destination: GeoPoint;
      stops?: GeoPoint[];
      category: VehicleCategoryCode;
      paymentMethod: PaymentMethod;
      fareLockQuoteId?: string;
      scheduledForIso?: string;
      isRoundTrip?: boolean;
      tripTag?: 'STANDARD' | 'AIRPORT' | 'RAILWAY' | 'CAMPUS' | 'NIGHTGUARD';
      passengerSeats?: number;
      guestRider?: { name: string; phone: string };
      promoCode?: string;
      idempotencyKey?: string;
    },
  ): Promise<RideRecord> {
    if (input.idempotencyKey) {
      const existingId = this.memIdempotency.get(input.idempotencyKey);
      if (existingId) {
        const existing = this.memRides.get(existingId);
        if (existing) return existing;
      }
    }

    if (!input.scheduledForIso) {
      for (const ride of this.memRides.values()) {
        if (
          ride.passengerId === passengerId &&
          !ride.scheduledForIso &&
          isActiveRideStatus(ride.status)
        ) {
          throw new ConflictException({
            code: 'CONCURRENT_ACTIVE_RIDE',
            message: 'Passenger already has an active ride in progress',
          });
        }
      }
    }

    const catCfg = VEHICLE_CATEGORIES[input.category];
    const requestedSeats = input.passengerSeats ?? 1;
    if (requestedSeats > catCfg.capacity) {
      throw new BadRequestException(
        `${catCfg.name} supports maximum ${catCfg.capacity} passenger(s)`,
      );
    }

    let distanceKm = computeRouteDistanceKm([
      input.pickup,
      ...(input.stops ?? []),
      input.destination,
    ]);
    let durationMin = estimateTravelDurationMinutes(distanceKm);
    let lockedFarePaise: number;

    if (input.fareLockQuoteId) {
      const verifiedQuote = await this.pricingService.verifyQuoteById(
        input.fareLockQuoteId,
        passengerId,
      );
      distanceKm = verifiedQuote.estimatedDistanceKm;
      durationMin = verifiedQuote.estimatedDurationMin;
      lockedFarePaise = verifiedQuote.breakdown.totalPaise;
      await this.pricingService.markQuoteConsumed(verifiedQuote.quoteId);
    } else {
      const promo = input.promoCode?.trim().toUpperCase() === 'YATRIGREEN' ? 15 : 0;
      const breakdown = calculateFareBreakdown({
        category: input.category,
        distanceKm,
        durationMinutes: durationMin,
        isRoundTrip: input.isRoundTrip,
        promoDiscountPct: promo,
        promoMaxDiscountPaise: 5000,
      });
      lockedFarePaise = breakdown.totalPaise;
    }

    const rideId = `ride_${randomUUID()}`;
    const nowIso = new Date().toISOString();
    const initialStatus = input.scheduledForIso ? RideStatus.REQUESTED : RideStatus.MATCHING;
    const rideOtp = generateNumericOtp(4);

    const record: RideRecord = {
      id: rideId,
      passengerId,
      driverId: null,
      vehicleId: null,
      category: input.category,
      status: initialStatus,
      tripTag: input.tripTag ?? 'STANDARD',
      paymentMethod: input.paymentMethod,
      pickup: input.pickup,
      destination: input.destination,
      stops: input.stops ?? [],
      isRoundTrip: Boolean(input.isRoundTrip),
      scheduledForIso: input.scheduledForIso ?? null,
      passengerSeats: requestedSeats,
      guestRider: input.guestRider ?? null,
      rideOtp,
      estimatedDistanceKm: distanceKm,
      estimatedDurationMin: durationMin,
      lockedFarePaise,
      finalFarePaise: null,
      cancellationFeePaise: 0,
      idempotencyKey: input.idempotencyKey ?? null,
      fareLockQuoteId: input.fareLockQuoteId ?? null,
      statusHistory: [
        {
          fromStatus: null,
          toStatus: RideStatus.REQUESTED,
          actorId: passengerId,
          createdAtIso: nowIso,
        },
        ...(initialStatus === RideStatus.MATCHING
          ? [
              {
                fromStatus: RideStatus.REQUESTED,
                toStatus: RideStatus.MATCHING,
                actorId: passengerId,
                note: 'SmartMatch search initiated',
                createdAtIso: nowIso,
              },
            ]
          : []),
      ],
      createdAtIso: nowIso,
    };

    if (this.prisma.isConnected()) {
      await this.prisma.ride.create({
        data: {
          id: record.id,
          passengerId,
          categoryCode: record.category,
          status: record.status,
          tripTag: record.tripTag,
          paymentMethod: record.paymentMethod,
          pickupLat: record.pickup.lat,
          pickupLng: record.pickup.lng,
          pickupAddress: record.pickup.address ?? 'Selected Pickup',
          dropLat: record.destination.lat,
          dropLng: record.destination.lng,
          dropAddress: record.destination.address ?? 'Selected Destination',
          isRoundTrip: record.isRoundTrip,
          scheduledFor: record.scheduledForIso ? new Date(record.scheduledForIso) : null,
          passengerSeats: record.passengerSeats,
          rideOtp: record.rideOtp,
          estimatedDistanceKm: record.estimatedDistanceKm,
          estimatedDurationMin: record.estimatedDurationMin,
          lockedFarePaise: record.lockedFarePaise,
          fareQuoteId: record.fareLockQuoteId ?? undefined,
          idempotencyKey: record.idempotencyKey ?? undefined,
        },
      });
    }

    this.memRides.set(record.id, record);
    if (input.idempotencyKey) {
      this.memIdempotency.set(input.idempotencyKey, record.id);
    }
    return record;
  }

  listRidesForUser(userId: string, role: UserRole): RideRecord[] {
    const all = [...this.memRides.values()];
    if (role === UserRole.ADMIN || role === UserRole.SUPPORT_AGENT) {
      return all;
    }
    if (role === UserRole.DRIVER) {
      return all.filter((r) => r.driverId === userId || r.status === RideStatus.MATCHING);
    }
    return all.filter((r) => r.passengerId === userId);
  }

  getRideOrThrow(rideId: string, callerId?: string, callerRole?: UserRole): RideRecord {
    const ride = this.memRides.get(rideId);
    if (!ride) {
      throw new NotFoundException('Ride not found');
    }
    if (
      callerId &&
      callerRole &&
      callerRole !== UserRole.ADMIN &&
      callerRole !== UserRole.SUPPORT_AGENT &&
      ride.passengerId !== callerId &&
      ride.driverId !== callerId
    ) {
      throw new ForbiddenException('Access denied for this ride');
    }
    return ride;
  }

  assignDriver(rideId: string, driverId: string, vehicleId: string): RideRecord {
    const ride = this.getRideOrThrow(rideId);
    assertValidRideTransition(ride.status, RideStatus.DRIVER_ASSIGNED);
    const nowIso = new Date().toISOString();
    const prev = ride.status;
    ride.driverId = driverId;
    ride.vehicleId = vehicleId;
    ride.status = RideStatus.DRIVER_ASSIGNED;
    ride.statusHistory.push({
      fromStatus: prev,
      toStatus: RideStatus.DRIVER_ASSIGNED,
      actorId: driverId,
      note: 'Assigned via SmartMatch',
      createdAtIso: nowIso,
    });
    return ride;
  }

  transitionStatus(
    rideId: string,
    nextStatus: RideStatus,
    actorId: string,
    note?: string,
  ): RideRecord {
    const ride = this.getRideOrThrow(rideId);
    assertValidRideTransition(ride.status, nextStatus);
    const prev = ride.status;
    const nowIso = new Date().toISOString();
    ride.status = nextStatus;
    if (nextStatus === RideStatus.MATCHING) {
      ride.driverId = null;
      ride.vehicleId = null;
    }
    if (nextStatus === RideStatus.COMPLETED) {
      ride.completedAtIso = nowIso;
      ride.finalFarePaise = ride.lockedFarePaise;
    }
    ride.statusHistory.push({
      fromStatus: prev,
      toStatus: nextStatus,
      actorId,
      note,
      createdAtIso: nowIso,
    });
    return ride;
  }

  verifyOtpAndStartRide(rideId: string, driverId: string, otp: string): RideRecord {
    const ride = this.getRideOrThrow(rideId);
    if (ride.driverId && ride.driverId !== driverId) {
      throw new ForbiddenException('Only assigned captain can start this ride');
    }
    if (!verifyOtpConstantTime(ride.rideOtp, otp)) {
      throw new BadRequestException('Invalid ride verification OTP');
    }
    assertValidRideTransition(ride.status, RideStatus.IN_PROGRESS);
    const prev = ride.status;
    const nowIso = new Date().toISOString();
    ride.status = RideStatus.IN_PROGRESS;
    ride.startedAtIso = nowIso;
    ride.statusHistory.push({
      fromStatus: prev,
      toStatus: RideStatus.IN_PROGRESS,
      actorId: driverId,
      note: 'Passenger OTP verified',
      createdAtIso: nowIso,
    });
    return ride;
  }

  cancelRide(rideId: string, actorId: string, actorRole: UserRole, reason: string): RideRecord {
    const ride = this.getRideOrThrow(rideId, actorId, actorRole);
    assertValidRideTransition(ride.status, RideStatus.CANCELLED);

    const cancelledBy =
      actorRole === UserRole.DRIVER
        ? 'DRIVER'
        : actorRole === UserRole.PASSENGER
          ? 'PASSENGER'
          : 'SYSTEM';

    const fee = computeCancellationFeePaise(
      ride.status,
      VEHICLE_CATEGORIES[ride.category].cancellationFeePaise,
      cancelledBy,
    );

    const prev = ride.status;
    const nowIso = new Date().toISOString();
    ride.status = RideStatus.CANCELLED;
    ride.cancellationFeePaise = fee;
    ride.cancellationReason = reason;
    ride.cancelledAtIso = nowIso;
    ride.statusHistory.push({
      fromStatus: prev,
      toStatus: RideStatus.CANCELLED,
      actorId,
      note: `${reason} (fee: ${fee} paise)`,
      createdAtIso: nowIso,
    });
    return ride;
  }

  async repeatRide(rideId: string, passengerId: string): Promise<RideRecord> {
    const previous = this.getRideOrThrow(rideId, passengerId, UserRole.PASSENGER);
    return this.createRide(passengerId, {
      pickup: previous.pickup,
      destination: previous.destination,
      stops: previous.stops,
      category: previous.category,
      paymentMethod: previous.paymentMethod,
      isRoundTrip: previous.isRoundTrip,
      tripTag: previous.tripTag,
    });
  }
}
