import { describe, expect, it } from 'vitest';
import { NotificationDispatcher } from '@yatri/notifications';
import { VehicleCategoryCode } from '@yatri/types';
import {
  processCarbonReport,
  processCommuteTrigger,
  processDocumentExpiry,
  processFareLockExpiry,
  processMatchingTimeout,
  processNotificationDispatch,
  processTelemetrySimulation,
} from '../processors.js';
import { YATRI_QUEUES } from '../queues.js';

describe('@yatri/worker BullMQ job processors', () => {
  it('registers all 7 unique YATRI queue namespaces', () => {
    const names = Object.values(YATRI_QUEUES);
    expect(names).toHaveLength(7);
    expect(new Set(names).size).toBe(7);
  });

  it('handles matching timeouts and max attempt exhaustion cleanly', () => {
    const retry = processMatchingTimeout({
      rideId: 'ride-1',
      timedOutDriverId: 'drv-1',
      attempt: 1,
      maxAttempts: 3,
    });
    expect(retry.action).toBe('REASSIGN');
    expect(retry.nextAttempt).toBe(2);

    const exhausted = processMatchingTimeout({
      rideId: 'ride-1',
      timedOutDriverId: 'drv-3',
      attempt: 3,
      maxAttempts: 3,
    });
    expect(exhausted.action).toBe('EXHAUSTED_NO_DRIVER');
  });

  it('evaluates FareLock expiration accurately including exact and malformed dates', () => {
    const active = processFareLockExpiry({
      quoteId: 'qt-1',
      passengerId: 'usr-1',
      expiresAtIso: '2026-12-16T12:00:00.000Z',
      nowIso: '2026-12-16T11:58:00.000Z',
    });
    expect(active.expired).toBe(false);

    const expired = processFareLockExpiry({
      quoteId: 'qt-1',
      passengerId: 'usr-1',
      expiresAtIso: '2026-12-16T12:00:00.000Z',
      nowIso: '2026-12-16T12:00:05.000Z',
    });
    expect(expired.expired).toBe(true);

    const malformed = processFareLockExpiry({
      quoteId: 'qt-bad',
      passengerId: 'usr-1',
      expiresAtIso: 'invalid-date',
      nowIso: '2026-12-16T12:00:00.000Z',
    });
    expect(malformed.expired).toBe(false);
  });

  it('respects recurring commute exception dates', () => {
    const skip = processCommuteTrigger({
      commuteId: 'com-1',
      passengerId: 'usr-1',
      dateIso: '2026-12-25',
      exceptionDatesIso: ['2026-12-25'],
      pickupTimeLocal: '08:30',
    });
    expect(skip.shouldScheduleRide).toBe(false);

    const run = processCommuteTrigger({
      commuteId: 'com-1',
      passengerId: 'usr-1',
      dateIso: '2026-12-28',
      exceptionDatesIso: ['2026-12-25'],
      pickupTimeLocal: '08:30',
    });
    expect(run.shouldScheduleRide).toBe(true);
  });

  it('clamps out-of-range simulated telemetry step indices safely', () => {
    const underflow = processTelemetrySimulation({
      rideId: 'ride-u',
      driverId: 'drv-sim-1',
      start: { lat: 12.9756, lng: 77.6066 },
      end: { lat: 12.9352, lng: 77.6245 },
      stepIndex: -4,
      totalSteps: 5,
    });
    expect(underflow.progressPct).toBe(0);
    expect(underflow.isSimulated).toBe(true);

    const overflow = processTelemetrySimulation({
      rideId: 'ride-o',
      driverId: 'drv-sim-1',
      start: { lat: 12.9756, lng: 77.6066 },
      end: { lat: 12.9352, lng: 77.6245 },
      stepIndex: 99,
      totalSteps: 5,
    });
    expect(overflow.progressPct).toBe(100);
    expect(overflow.etaMinutes).toBeGreaterThanOrEqual(1);
  });

  it('generates clearly tagged simulated telemetry steps and monthly carbon summaries', () => {
    const sim = processTelemetrySimulation({
      rideId: 'ride-2',
      driverId: 'drv-sim-1',
      start: { lat: 12.9756, lng: 77.6066 },
      end: { lat: 12.9352, lng: 77.6245 },
      stepIndex: 2,
      totalSteps: 5,
    });
    expect(sim.isSimulated).toBe(true);
    expect(sim.progressPct).toBe(50);

    const report = processCarbonReport({
      userId: 'usr-1',
      monthKey: '2026-12',
      trips: [
        { category: VehicleCategoryCode.EV, distanceKm: 10 },
        { category: VehicleCategoryCode.BIKE, distanceKm: 5 },
      ],
    });
    expect(report.totalTrips).toBe(2);
    expect(report.totalSavedGrams).toBeGreaterThan(0);
    expect(report.methodologyNote).toContain('estimates');

    const empty = processCarbonReport({
      userId: 'usr-2',
      monthKey: '2026-12',
      trips: [],
    });
    expect(empty.totalTrips).toBe(0);
    expect(empty.totalSavedGrams).toBe(0);
  });

  it('skips distant document expiry warnings and notifies when within window or expired', async () => {
    const dispatcher = new NotificationDispatcher();
    const distant = await processDocumentExpiry(
      {
        driverId: 'drv-1',
        documentType: 'INSURANCE',
        expiresAtIso: '2027-06-01T00:00:00.000Z',
        nowIso: '2026-12-16T00:00:00.000Z',
        warnWindowDays: 14,
      },
      dispatcher,
    );
    expect(distant.alertSent).toBe(false);

    const expiredDoc = await processDocumentExpiry(
      {
        driverId: 'drv-1',
        documentType: 'INSURANCE',
        expiresAtIso: '2026-12-10T00:00:00.000Z',
        nowIso: '2026-12-16T00:00:00.000Z',
      },
      dispatcher,
    );
    expect(expiredDoc.alertSent).toBe(true);
    expect(expiredDoc.daysRemaining).toBeLessThan(0);
  });

  it('deduplicates repeated notification dispatch jobs sharing the same deduplicationKey', async () => {
    const dispatcher = new NotificationDispatcher();
    const first = await processNotificationDispatch(
      {
        userId: 'drv-1',
        channel: 'SMS',
        category: 'DRIVER_ASSIGNED',
        title: 'New Ride Assigned',
        body: 'Pickup at MG Road Metro.',
        deduplicationKey: 'assign_ride_99_drv_1',
      },
      dispatcher,
    );
    expect(first.status).toBe('DELIVERED');
    expect(first.isSimulated).toBe(true);

    const duplicate = await processNotificationDispatch(
      {
        userId: 'drv-1',
        channel: 'SMS',
        category: 'DRIVER_ASSIGNED',
        title: 'New Ride Assigned',
        body: 'Pickup at MG Road Metro.',
        deduplicationKey: 'assign_ride_99_drv_1',
      },
      dispatcher,
    );
    expect(duplicate.status).toBe('DEDUPLICATED');
  });
});
