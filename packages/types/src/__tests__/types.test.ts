import { describe, expect, it } from 'vitest';
import {
  ACTIVE_RIDE_STATUSES,
  ALL_USER_ROLES,
  ALL_VEHICLE_CATEGORIES,
  PaymentMethod,
  RideStatus,
  SubscriptionPlanType,
  TERMINAL_RIDE_STATUSES,
  TicketCategory,
  isActiveRideStatus,
  isTerminalRideStatus,
} from '../index.js';

describe('@yatri/types domain invariants', () => {
  it('defines all 5 user roles and all 9 vehicle categories cleanly', () => {
    expect(ALL_USER_ROLES).toHaveLength(5);
    expect(ALL_USER_ROLES).toEqual(
      expect.arrayContaining(['PASSENGER', 'DRIVER', 'FLEET_MANAGER', 'SUPPORT_AGENT', 'ADMIN']),
    );
    expect(ALL_VEHICLE_CATEGORIES).toHaveLength(9);
  });

  it('partitions all 10 RideStatus values cleanly between active and terminal helpers', () => {
    const allStatuses = Object.values(RideStatus);
    expect(allStatuses).toHaveLength(10);
    expect(ACTIVE_RIDE_STATUSES.length + TERMINAL_RIDE_STATUSES.length).toBe(allStatuses.length);

    for (const status of allStatuses) {
      const active = isActiveRideStatus(status);
      const terminal = isTerminalRideStatus(status);
      expect(active !== terminal).toBe(true);
    }
  });

  it('exports all 6 YATRI Plus plans, 4 payment methods, and 8 support ticket categories', () => {
    expect(Object.values(SubscriptionPlanType)).toHaveLength(6);
    expect(Object.values(PaymentMethod)).toHaveLength(4);
    expect(Object.values(TicketCategory)).toHaveLength(8);
  });
});
