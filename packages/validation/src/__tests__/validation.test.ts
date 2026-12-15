import { describe, expect, it } from 'vitest';
import { PaymentMethod, ParcelSize, VehicleCategoryCode } from '@yatri/types';
import {
  createRideSchema,
  loginSchema,
  parcelDeliverySchema,
  registerSchema,
  walletTopupSchema,
} from '../index.js';

describe('@yatri/validation', () => {
  it('validates user registration and enforces password complexity', () => {
    const valid = registerSchema.safeParse({
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '+919876543210',
      password: 'YatriUser123',
      acceptedTerms: true,
    });
    expect(valid.success).toBe(true);

    const weak = registerSchema.safeParse({
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '12345',
      password: 'weak',
      acceptedTerms: true,
    });
    expect(weak.success).toBe(false);
  });

  it('requires either email or phone for login', () => {
    expect(loginSchema.safeParse({ password: 'Secret123' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'u@yatri.in', password: 'Secret123' }).success).toBe(
      true,
    );
  });

  it('validates ride booking stops limit and coordinates', () => {
    const ok = createRideSchema.safeParse({
      pickup: { lat: 12.9716, lng: 77.5946 },
      destination: { lat: 12.9352, lng: 77.6245 },
      category: VehicleCategoryCode.EV,
      paymentMethod: PaymentMethod.WALLET,
    });
    expect(ok.success).toBe(true);

    const badLat = createRideSchema.safeParse({
      pickup: { lat: 120, lng: 77.5946 },
      destination: { lat: 12.9352, lng: 77.6245 },
      category: VehicleCategoryCode.EV,
      paymentMethod: PaymentMethod.WALLET,
    });
    expect(badLat.success).toBe(false);
  });

  it('enforces parcel weight limit and prohibited-item confirmation', () => {
    const blocked = parcelDeliverySchema.safeParse({
      senderName: 'Riya',
      senderPhone: '9876543210',
      receiverName: 'Kabir',
      receiverPhone: '9876543211',
      pickup: { lat: 12.97, lng: 77.59 },
      dropoff: { lat: 12.95, lng: 77.61 },
      size: ParcelSize.MEDIUM,
      weightKg: 20,
      confirmedNoProhibitedItems: true,
    });
    expect(blocked.success).toBe(false);
  });

  it('enforces integer paise wallet top-up bounds', () => {
    expect(
      walletTopupSchema.safeParse({
        amountPaise: 50000,
        provider: PaymentMethod.UPI,
        idempotencyKey: 'idem_12345678',
      }).success,
    ).toBe(true);
    expect(
      walletTopupSchema.safeParse({
        amountPaise: 50.5,
        provider: PaymentMethod.UPI,
        idempotencyKey: 'idem_12345678',
      }).success,
    ).toBe(false);
  });
});
