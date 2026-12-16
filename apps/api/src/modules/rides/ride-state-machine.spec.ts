import { BadRequestException } from '@nestjs/common';
import { RideStatus } from '@yatri/types';
import {
  assertValidRideTransition,
  canTransitionRide,
  computeCancellationFeePaise,
} from './ride-state-machine';

describe('Ride State Machine', () => {
  it('allows valid end-to-end happy path transitions', () => {
    const path: RideStatus[] = [
      RideStatus.REQUESTED,
      RideStatus.MATCHING,
      RideStatus.DRIVER_ASSIGNED,
      RideStatus.DRIVER_ARRIVING,
      RideStatus.DRIVER_ARRIVED,
      RideStatus.IN_PROGRESS,
      RideStatus.COMPLETED,
    ];
    for (let i = 0; i < path.length - 1; i += 1) {
      expect(canTransitionRide(path[i]!, path[i + 1]!)).toBe(true);
      expect(() => assertValidRideTransition(path[i]!, path[i + 1]!)).not.toThrow();
    }
  });

  it('rejects illegal transitions such as skipping OTP start or cancelling completed rides', () => {
    expect(() => assertValidRideTransition(RideStatus.REQUESTED, RideStatus.IN_PROGRESS)).toThrow(
      BadRequestException,
    );
    expect(() => assertValidRideTransition(RideStatus.COMPLETED, RideStatus.CANCELLED)).toThrow(
      BadRequestException,
    );
    expect(() =>
      assertValidRideTransition(RideStatus.DRIVER_ASSIGNED, RideStatus.COMPLETED),
    ).toThrow(BadRequestException);
  });

  it('supports reassignment back to MATCHING and transparent cancellation fees', () => {
    expect(canTransitionRide(RideStatus.DRIVER_ARRIVING, RideStatus.MATCHING)).toBe(true);
    expect(computeCancellationFeePaise(RideStatus.MATCHING, 3000, 'PASSENGER')).toBe(0);
    expect(computeCancellationFeePaise(RideStatus.DRIVER_ARRIVING, 3000, 'PASSENGER')).toBe(1500);
    expect(computeCancellationFeePaise(RideStatus.DRIVER_ARRIVED, 3000, 'PASSENGER')).toBe(3000);
    expect(computeCancellationFeePaise(RideStatus.DRIVER_ARRIVED, 3000, 'DRIVER')).toBe(0);
  });
});
