import { describe, expect, it } from 'vitest';
import {
  ACTIVE_RIDE_STATUSES,
  ALL_USER_ROLES,
  ALL_VEHICLE_CATEGORIES,
  RideStatus,
  TERMINAL_RIDE_STATUSES,
  UserRole,
  VehicleCategoryCode,
  isActiveRideStatus,
  isTerminalRideStatus,
} from '../index.js';

describe('@yatri/types', () => {
  it('defines all five platform user roles', () => {
    expect(ALL_USER_ROLES).toHaveLength(5);
    expect(ALL_USER_ROLES).toEqual(
      expect.arrayContaining([
        UserRole.PASSENGER,
        UserRole.DRIVER,
        UserRole.FLEET_MANAGER,
        UserRole.SUPPORT_AGENT,
        UserRole.ADMIN,
      ]),
    );
  });

  it('defines all nine vehicle categories', () => {
    expect(ALL_VEHICLE_CATEGORIES).toHaveLength(9);
    expect(ALL_VEHICLE_CATEGORIES).toContain(VehicleCategoryCode.BIKE);
    expect(ALL_VEHICLE_CATEGORIES).toContain(VehicleCategoryCode.CAMPUS);
    expect(ALL_VEHICLE_CATEGORIES).toContain(VehicleCategoryCode.EXPRESS);
  });

  it('partitions ride statuses into active and terminal states without overlap', () => {
    const allStatuses = Object.values(RideStatus);
    expect(ACTIVE_RIDE_STATUSES.length + TERMINAL_RIDE_STATUSES.length).toBe(allStatuses.length);

    for (const status of TERMINAL_RIDE_STATUSES) {
      expect(isTerminalRideStatus(status)).toBe(true);
      expect(isActiveRideStatus(status)).toBe(false);
    }

    for (const status of ACTIVE_RIDE_STATUSES) {
      expect(isActiveRideStatus(status)).toBe(true);
      expect(isTerminalRideStatus(status)).toBe(false);
    }
  });
});
