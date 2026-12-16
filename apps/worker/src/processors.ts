import { CARBON_METHODOLOGY_DISCLOSURE, estimateTripCarbonSavingsGrams } from '@yatri/config';
import {
  estimateTravelDurationMinutes,
  generateSimulatedRouteTrack,
  haversineDistanceKm,
} from '@yatri/geospatial';
import { NotificationDispatcher } from '@yatri/notifications';
import type {
  CarbonReportJob,
  CommuteTriggerJob,
  DocumentExpiryJob,
  FareLockExpiryJob,
  MatchingTimeoutJob,
  NotificationDispatchJob,
  TelemetrySimulationJob,
} from './queues.js';

export function processMatchingTimeout(job: MatchingTimeoutJob): {
  action: 'REASSIGN' | 'EXHAUSTED_NO_DRIVER';
  nextAttempt: number;
  excludedDriverId: string;
} {
  if (job.attempt >= job.maxAttempts) {
    return {
      action: 'EXHAUSTED_NO_DRIVER',
      nextAttempt: job.attempt,
      excludedDriverId: job.timedOutDriverId,
    };
  }
  return {
    action: 'REASSIGN',
    nextAttempt: job.attempt + 1,
    excludedDriverId: job.timedOutDriverId,
  };
}

export function processFareLockExpiry(job: FareLockExpiryJob): {
  quoteId: string;
  expired: boolean;
  checkedAtIso: string;
} {
  const nowMs = job.nowIso ? Date.parse(job.nowIso) : Date.now();
  const expiresMs = Date.parse(job.expiresAtIso);
  return {
    quoteId: job.quoteId,
    expired: Number.isFinite(expiresMs) && nowMs >= expiresMs,
    checkedAtIso: new Date(nowMs).toISOString(),
  };
}

export function processCommuteTrigger(job: CommuteTriggerJob): {
  commuteId: string;
  shouldScheduleRide: boolean;
  reason: string;
} {
  if (job.exceptionDatesIso.includes(job.dateIso)) {
    return {
      commuteId: job.commuteId,
      shouldScheduleRide: false,
      reason: `Skipped due to holiday/schedule exception on ${job.dateIso}`,
    };
  }
  return {
    commuteId: job.commuteId,
    shouldScheduleRide: true,
    reason: `Ready to schedule commute booking for ${job.dateIso} at ${job.pickupTimeLocal}`,
  };
}

export function processTelemetrySimulation(job: TelemetrySimulationJob): {
  rideId: string;
  driverId: string;
  lat: number;
  lng: number;
  progressPct: number;
  etaMinutes: number;
  isSimulated: true;
} {
  const track = generateSimulatedRouteTrack(job.start, job.end, Math.max(2, job.totalSteps));
  const safeIdx = Math.max(0, Math.min(job.stepIndex, track.length - 1));
  const point = track[safeIdx]!;
  const remainingKm = haversineDistanceKm(point, job.end);
  return {
    rideId: job.rideId,
    driverId: job.driverId,
    lat: point.lat,
    lng: point.lng,
    progressPct: point.progressPct,
    etaMinutes: estimateTravelDurationMinutes(remainingKm),
    isSimulated: true,
  };
}

export function processCarbonReport(job: CarbonReportJob): {
  userId: string;
  monthKey: string;
  totalTrips: number;
  totalDistanceKm: number;
  totalEmissionsGrams: number;
  totalSavedGrams: number;
  methodologyNote: string;
} {
  let totalDistanceKm = 0;
  let totalEmissionsGrams = 0;
  let totalSavedGrams = 0;

  for (const trip of job.trips) {
    totalDistanceKm += trip.distanceKm;
    const est = estimateTripCarbonSavingsGrams(trip.category, trip.distanceKm);
    totalEmissionsGrams += est.estimatedEmissionsGrams;
    totalSavedGrams += est.estimatedSavedGrams;
  }

  return {
    userId: job.userId,
    monthKey: job.monthKey,
    totalTrips: job.trips.length,
    totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
    totalEmissionsGrams,
    totalSavedGrams,
    methodologyNote: CARBON_METHODOLOGY_DISCLOSURE.measurementNotice,
  };
}

export async function processDocumentExpiry(
  job: DocumentExpiryJob,
  dispatcher = new NotificationDispatcher(),
): Promise<{
  driverId: string;
  daysRemaining: number;
  alertSent: boolean;
}> {
  const nowMs = job.nowIso ? Date.parse(job.nowIso) : Date.now();
  const expiresMs = Date.parse(job.expiresAtIso);
  const daysRemaining = Math.ceil((expiresMs - nowMs) / (1000 * 60 * 60 * 24));
  const warnWindow = job.warnWindowDays ?? 14;

  if (daysRemaining <= warnWindow) {
    await dispatcher.dispatch({
      userId: job.driverId,
      channel: 'IN_APP',
      category: 'DOCUMENT_EXPIRY',
      title: `${job.documentType} expiry reminder`,
      body:
        daysRemaining <= 0
          ? `Your ${job.documentType} has expired. Please upload a renewed document.`
          : `Your ${job.documentType} expires in ${daysRemaining} day(s).`,
      deduplicationKey: `doc-exp-${job.driverId}-${job.documentType}-${job.expiresAtIso.slice(0, 10)}`,
    });
    return { driverId: job.driverId, daysRemaining, alertSent: true };
  }

  return { driverId: job.driverId, daysRemaining, alertSent: false };
}

export async function processNotificationDispatch(
  job: NotificationDispatchJob,
  dispatcher = new NotificationDispatcher(),
) {
  return dispatcher.dispatch(job);
}
