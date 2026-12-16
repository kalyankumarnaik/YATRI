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

describe('@yatri/worker BullMQ job processors', () => {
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

  it('evaluates FareLock expiration accurately', () => {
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
    expect(sim.etaMinutes).toBeGreaterThanOrEqual(1);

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
  });

  it('alerts drivers ahead of document expiry and processes notification jobs', async () => {
    const dispatcher = new NotificationDispatcher();
    const soon = await processDocumentExpiry(
      {
        driverId: 'drv-1',
        documentType: 'DRIVING_LICENSE',
        expiresAtIso: '2026-12-24T00:00:00.000Z',
        nowIso: '2026-12-16T00:00:00.000Z',
      },
      dispatcher,
    );
    expect(soon.alertSent).toBe(true);

    const receipt = await processNotificationDispatch(
      {
        userId: 'drv-1',
        channel: 'SMS',
        category: 'DRIVER_ASSIGNED',
        title: 'New Ride Assigned',
        body: 'Pickup at MG Road Metro.',
      },
      dispatcher,
    );
    expect(receipt.status).toBe('DELIVERED');
    expect(receipt.isSimulated).toBe(true);
  });
});
