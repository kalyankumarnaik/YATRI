import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('@yatri/database complete schema & migrations', () => {
  it('defines all normalized domain models across identity, mobility, finance, safety, and AI', () => {
    const schema = readFileSync(resolve(process.cwd(), 'prisma/schema.prisma'), 'utf8');
    const requiredModels = [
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
    ];

    for (const model of requiredModels) {
      expect(schema).toContain(model);
    }
  });

  it('includes PostGIS spatial SQL and deterministic seed script', () => {
    expect(existsSync(resolve(process.cwd(), 'prisma/sql/001_postgis_indexes.sql'))).toBe(true);
    expect(existsSync(resolve(process.cwd(), 'prisma/seed.ts'))).toBe(true);
  });
});
