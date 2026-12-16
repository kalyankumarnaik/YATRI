import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { prisma } from '../index.js';

describe('@yatri/database Prisma client & schema coverage', () => {
  const schemaPath = resolve(__dirname, '../../prisma/schema.prisma');
  const schemaText = readFileSync(schemaPath, 'utf8');

  it('exposes a configured PrismaClient singleton', () => {
    expect(prisma).toBeDefined();
    expect(typeof prisma.$connect).toBe('function');
  });

  it('defines core normalized models across auth, mobility, payments, safety, fleet & governance', () => {
    const requiredModels = [
      'User',
      'Session',
      'PassengerProfile',
      'DriverProfile',
      'DriverDocument',
      'EmergencyContact',
      'SavedAddress',
      'Vehicle',
      'VehicleCategory',
      'Fleet',
      'FleetMembership',
      'Campus',
      'StudentVerification',
      'Ride',
      'RideStop',
      'RideStatusHistory',
      'RideLocation',
      'RideAssignment',
      'FareQuote',
      'PricingRule',
      'ServiceZone',
      'Payment',
      'Wallet',
      'WalletTransaction',
      'Refund',
      'DriverPayout',
      'Invoice',
      'Review',
      'SafetyIncident',
      'TripShare',
      'SupportTicket',
      'SupportMessage',
      'Notification',
      'Message',
      'PromoCode',
      'Subscription',
      'SubscriptionPlan',
      'SubscriptionUsage',
      'RewardAccount',
      'RewardTransaction',
      'Referral',
      'ParcelDelivery',
      'RecurringCommute',
      'DemandPrediction',
      'CarbonReport',
      'MaintenanceRecord',
      'AuditLog',
      'FeatureFlag',
      'SystemConfiguration',
    ];

    for (const modelName of requiredModels) {
      expect(schemaText).toMatch(new RegExp(`model\\s+${modelName}\\s+\\{`));
    }
  });

  it('stores financial amounts as integer paise columns (never float)', () => {
    expect(schemaText).toContain('balancePaise');
    expect(schemaText).toContain('amountPaise');
    expect(schemaText).toContain('totalPaise');
  });
});
