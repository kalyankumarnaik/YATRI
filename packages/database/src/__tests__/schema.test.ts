import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('@yatri/database core schema', () => {
  it('defines core identity, RBAC, session rotation, audit, and system models', () => {
    const schema = readFileSync(resolve(process.cwd(), 'prisma/schema.prisma'), 'utf8');
    for (const model of [
      'model Role',
      'model Permission',
      'model User',
      'model Session',
      'model PassengerProfile',
      'model DriverProfile',
      'model DriverDocument',
      'model EmergencyContact',
      'model SavedAddress',
      'model VehicleCategory',
      'model Vehicle',
      'model Fleet',
      'model FleetMembership',
      'model MaintenanceRecord',
      'model ServiceZone',
      'model PricingRule',
      'model FareQuote',
      'model Ride',
      'model RideStop',
      'model RideStatusHistory',
      'model RideLocation',
      'model RideAssignment',
      'model Wallet',
      'model WalletTransaction',
      'model Payment',
      'model Refund',
      'model DriverPayout',
      'model Invoice',
      'model SubscriptionPlan',
      'model Subscription',
      'model SubscriptionUsage',
      'model PromoCode',
      'model Campus',
      'model StudentVerification',
      'model Review',
      'model SafetyIncident',
      'model TripShare',
      'model SupportTicket',
      'model SupportMessage',
      'model Notification',
      'model Message',
      'model RewardAccount',
      'model RewardTransaction',
      'model Referral',
      'model ParcelDelivery',
      'model RecurringCommute',
      'model DemandPrediction',
      'model CarbonReport',
      'model AuditLog',
      'model FeatureFlag',
      'model SystemConfiguration',
    ]) {
      expect(schema).toContain(model);
    }
  });
});
