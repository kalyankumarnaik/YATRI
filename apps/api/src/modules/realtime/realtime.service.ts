import { ForbiddenException, Injectable } from '@nestjs/common';
import {
  detectRouteDeviation,
  estimateTravelDurationMinutes,
  generateSimulatedRouteTrack,
  haversineDistanceKm,
} from '@yatri/geospatial';
import { type DriverTelemetryEvent, RideStatus, UserRole } from '@yatri/types';
import { MessagesService, type RideChatMessage } from '../messages/messages.service';
import { RidesService } from '../rides/rides.service';
import type { RideRecord } from '../rides/rides.types';

export const MIN_TELEMETRY_INTERVAL_MS = 1000;
export const STALE_GPS_THRESHOLD_MS = 15_000;

export interface IngestTelemetryInput {
  driverId: string;
  rideId?: string;
  lat: number;
  lng: number;
  headingDeg?: number;
  speedKmh?: number;
  accuracyMeters?: number;
  isSimulated?: boolean;
  nowMs?: number;
}

export interface TelemetryIngestResult {
  accepted: boolean;
  throttled: boolean;
  telemetry: DriverTelemetryEvent;
  etaMinutes: number | null;
  deviation: { deviated: boolean; deviationKm: number } | null;
}

export interface RideSyncSnapshot {
  ride: RideRecord;
  telemetry: DriverTelemetryEvent | null;
  telemetryStale: boolean;
  telemetryAgeSeconds: number | null;
  etaMinutes: number | null;
  deviation: { deviated: boolean; deviationKm: number } | null;
  messages: RideChatMessage[];
  syncedAtIso: string;
}

@Injectable()
export class RealtimeService {
  private readonly latestByDriver = new Map<
    string,
    { event: DriverTelemetryEvent; acceptedAtMs: number }
  >();
  private readonly latestByRide = new Map<
    string,
    { event: DriverTelemetryEvent; acceptedAtMs: number }
  >();
  private readonly simStepByRide = new Map<string, number>();

  constructor(
    private readonly ridesService: RidesService,
    private readonly messagesService: MessagesService,
  ) {}

  ingestLocationUpdate(input: IngestTelemetryInput): TelemetryIngestResult {
    const nowMs = input.nowMs ?? Date.now();
    const prev = this.latestByDriver.get(input.driverId);

    if (prev && nowMs - prev.acceptedAtMs < MIN_TELEMETRY_INTERVAL_MS) {
      return {
        accepted: false,
        throttled: true,
        telemetry: prev.event,
        etaMinutes: null,
        deviation: null,
      };
    }

    const event: DriverTelemetryEvent = {
      driverId: input.driverId,
      rideId: input.rideId,
      lat: Number(input.lat.toFixed(6)),
      lng: Number(input.lng.toFixed(6)),
      headingDeg: input.headingDeg ?? 0,
      speedKmh: input.speedKmh ?? 24,
      accuracyMeters: input.accuracyMeters ?? 12,
      isSimulated: Boolean(input.isSimulated),
      recordedAtIso: new Date(nowMs).toISOString(),
    };

    let etaMinutes: number | null = null;
    let deviation: { deviated: boolean; deviationKm: number } | null = null;

    if (input.rideId) {
      const ride = this.ridesService.getRideOrThrow(input.rideId);
      const target = ride.status === RideStatus.IN_PROGRESS ? ride.destination : ride.pickup;
      const distKm = haversineDistanceKm({ lat: event.lat, lng: event.lng }, target);
      etaMinutes = estimateTravelDurationMinutes(distKm);
      deviation = detectRouteDeviation(
        { lat: event.lat, lng: event.lng },
        [ride.pickup, ...ride.stops, ride.destination],
        0.75,
      );
      this.latestByRide.set(input.rideId, { event, acceptedAtMs: nowMs });
    }

    this.latestByDriver.set(input.driverId, { event, acceptedAtMs: nowMs });

    return {
      accepted: true,
      throttled: false,
      telemetry: event,
      etaMinutes,
      deviation,
    };
  }

  getTelemetryStatus(
    rideId: string,
    nowMs = Date.now(),
  ): {
    telemetry: DriverTelemetryEvent | null;
    isStale: boolean;
    ageSeconds: number | null;
  } {
    const record = this.latestByRide.get(rideId);
    if (!record) {
      return { telemetry: null, isStale: false, ageSeconds: null };
    }
    const ageMs = Math.max(0, nowMs - record.acceptedAtMs);
    return {
      telemetry: record.event,
      isStale: ageMs > STALE_GPS_THRESHOLD_MS,
      ageSeconds: Math.round(ageMs / 1000),
    };
  }

  advanceSimulatedTrack(
    rideId: string,
    callerId: string,
    callerRole: UserRole,
    nowMs?: number,
  ): TelemetryIngestResult & { stepIndex: number; totalSteps: number; progressPct: number } {
    const ride = this.ridesService.getRideOrThrow(rideId, callerId, callerRole);
    const track = generateSimulatedRouteTrack(ride.pickup, ride.destination, 6);
    const currentStep = this.simStepByRide.get(ride.id) ?? 0;
    const nextIdx = Math.min(currentStep, track.length - 1);
    const point = track[nextIdx]!;
    this.simStepByRide.set(ride.id, Math.min(nextIdx + 1, track.length - 1));

    const driverId = ride.driverId ?? callerId;
    const result = this.ingestLocationUpdate({
      driverId,
      rideId: ride.id,
      lat: point.lat,
      lng: point.lng,
      headingDeg: 90,
      speedKmh: 28,
      accuracyMeters: 8,
      isSimulated: true,
      nowMs,
    });

    return {
      ...result,
      stepIndex: nextIdx,
      totalSteps: track.length,
      progressPct: point.progressPct,
    };
  }

  buildSyncSnapshot(
    rideId: string,
    callerId: string,
    callerRole: UserRole,
    nowMs = Date.now(),
  ): RideSyncSnapshot {
    const ride = this.ridesService.getRideOrThrow(rideId, callerId, callerRole);
    const status = this.getTelemetryStatus(rideId, nowMs);
    const messages = this.messagesService.listMessages(rideId, callerId, callerRole);

    let etaMinutes: number | null = ride.estimatedDurationMin;
    let deviation: { deviated: boolean; deviationKm: number } | null = null;
    if (status.telemetry) {
      const target = ride.status === RideStatus.IN_PROGRESS ? ride.destination : ride.pickup;
      etaMinutes = estimateTravelDurationMinutes(
        haversineDistanceKm({ lat: status.telemetry.lat, lng: status.telemetry.lng }, target),
      );
      deviation = detectRouteDeviation(
        { lat: status.telemetry.lat, lng: status.telemetry.lng },
        [ride.pickup, ...ride.stops, ride.destination],
        0.75,
      );
    }

    return {
      ride,
      telemetry: status.telemetry,
      telemetryStale: status.isStale,
      telemetryAgeSeconds: status.ageSeconds,
      etaMinutes,
      deviation,
      messages,
      syncedAtIso: new Date(nowMs).toISOString(),
    };
  }

  assertRideParticipant(rideId: string, callerId: string, callerRole: UserRole): RideRecord {
    try {
      return this.ridesService.getRideOrThrow(rideId, callerId, callerRole);
    } catch (err) {
      throw err instanceof ForbiddenException
        ? err
        : new ForbiddenException('Not authorized for realtime ride room');
    }
  }
}
