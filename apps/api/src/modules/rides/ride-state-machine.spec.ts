import { BadRequestException } from '@nestjs/common';
import { RideStatus } from '@yatri/types';
import {
  ALLOWED_RIDE_TRANSITIONS,
  assertValidRideTransition,
  canTransitionRide,
  computeCancellationFeePaise,
} from './ride-state-machine';

describe('Ride State Machine', () => {
  const allStatuses = Object.values(RideStatus);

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

  it('validates every legal and illegal transition across the full 10x10 RideStatus matrix', () => {
    for (const from of allStatuses) {
      const allowed = ALLOWED_RIDE_TRANSITIONS[from];
      for (const to of allStatuses) {
        const expected = allowed.includes(to);
        expect(canTransitionRide(from, to)).toBe(expected);
        if (expected) {
          expect(() => assertValidRideTransition(from, to)).not.toThrow();
        } else {
          try {
            assertValidRideTransition(from, to);
            throw new Error(`Expected ${from} -> ${to} to fail`);
          } catch (err) {
            expect(err).toBeInstanceOf(BadRequestException);
            const response = (err as BadRequestException).getResponse() as {
              code: string;
              details: { from: RideStatus; to: RideStatus; allowedNext: RideStatus[] };
            };
            expect(response.code).toBe('INVALID_RIDE_STATE_TRANSITION');
            expect(response.details.from).toBe(from);
            expect(response.details.to).toBe(to);
            expect(response.details.allowedNext).toEqual(allowed);
          }
        }
      }
    }
  });

  it.each([RideStatus.COMPLETED, RideStatus.CANCELLED, RideStatus.EXPIRED])(
    'treats terminal state %s as completely absorbing with zero outbound transitions',
    (terminalStatus) => {
      expect(ALLOWED_RIDE_TRANSITIONS[terminalStatus]).toEqual([]);
      for (const target of allStatuses) {
        expect(canTransitionRide(terminalStatus, target)).toBe(false);
      }
    },
  );

  it('allows NO_DRIVER_AVAILABLE recovery back to MATCHING or clean CANCELLED', () => {
    expect(canTransitionRide(RideStatus.NO_DRIVER_AVAILABLE, RideStatus.MATCHING)).toBe(true);
    expect(canTransitionRide(RideStatus.NO_DRIVER_AVAILABLE, RideStatus.CANCELLED)).toBe(true);
    expect(canTransitionRide(RideStatus.NO_DRIVER_AVAILABLE, RideStatus.DRIVER_ASSIGNED)).toBe(
      false,
    );
  });

  it('supports reassignment back to MATCHING from assigned and arriving stages', () => {
    expect(canTransitionRide(RideStatus.DRIVER_ASSIGNED, RideStatus.MATCHING)).toBe(true);
    expect(canTransitionRide(RideStatus.DRIVER_ARRIVING, RideStatus.MATCHING)).toBe(true);
    expect(canTransitionRide(RideStatus.DRIVER_ARRIVED, RideStatus.MATCHING)).toBe(false);
  });

  it('never permits skipping straight to IN_PROGRESS without DRIVER_ARRIVED OTP check', () => {
    for (const preArrived of [
      RideStatus.REQUESTED,
      RideStatus.MATCHING,
      RideStatus.DRIVER_ASSIGNED,
      RideStatus.DRIVER_ARRIVING,
    ]) {
      expect(canTransitionRide(preArrived, RideStatus.IN_PROGRESS)).toBe(false);
    }
  });

  it.each([
    { status: RideStatus.REQUESTED, fee: 3000, actor: 'PASSENGER' as const, expected: 0 },
    { status: RideStatus.MATCHING, fee: 3000, actor: 'PASSENGER' as const, expected: 0 },
    { status: RideStatus.DRIVER_ASSIGNED, fee: 3000, actor: 'PASSENGER' as const, expected: 0 },
    { status: RideStatus.DRIVER_ARRIVING, fee: 3000, actor: 'PASSENGER' as const, expected: 1500 },
    { status: RideStatus.DRIVER_ARRIVING, fee: 2501, actor: 'PASSENGER' as const, expected: 1251 },
    { status: RideStatus.DRIVER_ARRIVED, fee: 3000, actor: 'PASSENGER' as const, expected: 3000 },
    { status: RideStatus.IN_PROGRESS, fee: 3000, actor: 'PASSENGER' as const, expected: 0 },
    { status: RideStatus.DRIVER_ARRIVING, fee: 3000, actor: 'DRIVER' as const, expected: 0 },
    { status: RideStatus.DRIVER_ARRIVED, fee: 3000, actor: 'DRIVER' as const, expected: 0 },
    { status: RideStatus.DRIVER_ARRIVED, fee: 3000, actor: 'SYSTEM' as const, expected: 0 },
  ])(
    'computes integer cancellation fee ($expected paise) for $status by $actor',
    ({ status, fee, actor, expected }) => {
      expect(computeCancellationFeePaise(status, fee, actor)).toBe(expected);
    },
  );
});
