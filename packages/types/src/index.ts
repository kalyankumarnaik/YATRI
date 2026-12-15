export * from './enums.js';
export * from './domain.js';

import { ACTIVE_RIDE_STATUSES, type RideStatus, TERMINAL_RIDE_STATUSES } from './enums.js';

export function isTerminalRideStatus(status: RideStatus): boolean {
  return TERMINAL_RIDE_STATUSES.includes(status);
}

export function isActiveRideStatus(status: RideStatus): boolean {
  return ACTIVE_RIDE_STATUSES.includes(status);
}
