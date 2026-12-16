import { BadRequestException } from '@nestjs/common';
import { RideStatus } from '@yatri/types';

export const ALLOWED_RIDE_TRANSITIONS: Record<RideStatus, readonly RideStatus[]> = {
  [RideStatus.REQUESTED]: [RideStatus.MATCHING, RideStatus.CANCELLED, RideStatus.EXPIRED],
  [RideStatus.MATCHING]: [
    RideStatus.DRIVER_ASSIGNED,
    RideStatus.NO_DRIVER_AVAILABLE,
    RideStatus.CANCELLED,
    RideStatus.EXPIRED,
  ],
  [RideStatus.DRIVER_ASSIGNED]: [
    RideStatus.DRIVER_ARRIVING,
    RideStatus.MATCHING, // reassignment on driver cancel/timeout
    RideStatus.CANCELLED,
  ],
  [RideStatus.DRIVER_ARRIVING]: [
    RideStatus.DRIVER_ARRIVED,
    RideStatus.MATCHING,
    RideStatus.CANCELLED,
  ],
  [RideStatus.DRIVER_ARRIVED]: [RideStatus.IN_PROGRESS, RideStatus.CANCELLED, RideStatus.EXPIRED],
  [RideStatus.IN_PROGRESS]: [RideStatus.COMPLETED, RideStatus.CANCELLED],
  [RideStatus.COMPLETED]: [],
  [RideStatus.CANCELLED]: [],
  [RideStatus.EXPIRED]: [],
  [RideStatus.NO_DRIVER_AVAILABLE]: [RideStatus.MATCHING, RideStatus.CANCELLED],
};

export function canTransitionRide(from: RideStatus, to: RideStatus): boolean {
  return ALLOWED_RIDE_TRANSITIONS[from].includes(to);
}

export function assertValidRideTransition(from: RideStatus, to: RideStatus): void {
  if (!canTransitionRide(from, to)) {
    throw new BadRequestException({
      code: 'INVALID_RIDE_STATE_TRANSITION',
      message: `Cannot transition ride from ${from} to ${to}`,
      details: { from, to, allowedNext: ALLOWED_RIDE_TRANSITIONS[from] },
    });
  }
}

/**
 * Transparent cancellation fee rules in integer paise:
 * - Free cancellation during REQUESTED / MATCHING / DRIVER_ASSIGNED (< grace window)
 * - 50% fee during DRIVER_ARRIVING, 100% fee once DRIVER_ARRIVED
 */
export function computeCancellationFeePaise(
  status: RideStatus,
  categoryCancellationFeePaise: number,
  cancelledBy: 'PASSENGER' | 'DRIVER' | 'SYSTEM' = 'PASSENGER',
): number {
  if (cancelledBy !== 'PASSENGER') {
    return 0;
  }
  switch (status) {
    case RideStatus.DRIVER_ARRIVING:
      return Math.round(categoryCancellationFeePaise / 2);
    case RideStatus.DRIVER_ARRIVED:
      return categoryCancellationFeePaise;
    default:
      return 0;
  }
}
