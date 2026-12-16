import { describe, expect, it } from 'vitest';
import { ParcelSize, PaymentMethod, SubscriptionPlanType, VehicleCategoryCode } from '@yatri/types';
import {
  aiAssistantQuerySchema,
  campusVerificationSchema,
  cancelRideSchema,
  createFleetSchema,
  createRideSchema,
  createTripShareSchema,
  createVehicleSchema,
  driverOnboardSchema,
  driverPayoutRequestSchema,
  fareQuoteRequestSchema,
  fuelExpenseSchema,
  loginSchema,
  otpVerifySchema,
  parcelDeliverySchema,
  recurringCommuteSchema,
  redeemRewardsSchema,
  refundRequestSchema,
  registerSchema,
  subscriptionPurchaseSchema,
  uploadDriverDocumentSchema,
  verifyRideOtpSchema,
  walletTopupSchema,
} from '../index.js';

describe('@yatri/validation auth schemas', () => {
  it('validates registration and blocks admin self-escalation role', () => {
    const valid = registerSchema.safeParse({
      fullName: 'Aarav Sharma',
      email: 'Aarav@Example.com',
      phone: '+919876543210',
      password: 'YatriUser123',
      acceptedTerms: true,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe('aarav@example.com');
    }

    const adminAttempt = registerSchema.safeParse({
      fullName: 'Escalation User',
      email: 'admin@yatri.in',
      phone: '+919876543210',
      password: 'YatriUser123',
      role: 'ADMIN',
      acceptedTerms: true,
    });
    expect(adminAttempt.success).toBe(false);
  });

  it('rejects weak password or unchecked terms on register', () => {
    expect(
      registerSchema.safeParse({
        fullName: 'Aarav',
        email: 'a@b.com',
        phone: '+919876543210',
        password: 'lowercaseonly1',
        acceptedTerms: true,
      }).success,
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        fullName: 'Aarav',
        email: 'a@b.com',
        phone: '+919876543210',
        password: 'YatriUser123',
        acceptedTerms: false,
      }).success,
    ).toBe(false);
  });

  it('enforces login phone regex and OTP digit length bounds', () => {
    expect(loginSchema.safeParse({ password: 'Secret123' }).success).toBe(false);
    expect(loginSchema.safeParse({ phone: '1234567890', password: 'Secret123' }).success).toBe(
      false,
    );
    expect(loginSchema.safeParse({ phone: '9876543210', password: 'Secret123' }).success).toBe(
      true,
    );

    expect(
      otpVerifySchema.safeParse({ target: 'u@yatri.in', channel: 'EMAIL', otp: '123456' }).success,
    ).toBe(true);
    expect(
      otpVerifySchema.safeParse({ target: 'u@yatri.in', channel: 'EMAIL', otp: '123' }).success,
    ).toBe(false);
    expect(
      otpVerifySchema.safeParse({ target: 'u@yatri.in', channel: 'SMS', otp: '1234' }).success,
    ).toBe(false);
  });
});

describe('@yatri/validation ride, pricing & FareLock schemas', () => {
  it('enforces max 3 intermediate stops and FareLock TTL bounds (60–600s)', () => {
    const ok = fareQuoteRequestSchema.safeParse({
      pickup: { lat: 12.9716, lng: 77.5946 },
      destination: { lat: 12.9352, lng: 77.6245 },
      stops: [
        { lat: 12.96, lng: 77.6 },
        { lat: 12.95, lng: 77.61 },
        { lat: 12.94, lng: 77.62 },
      ],
      category: VehicleCategoryCode.MINI,
      lockSeconds: 300,
    });
    expect(ok.success).toBe(true);

    const tooManyStops = fareQuoteRequestSchema.safeParse({
      pickup: { lat: 12.9716, lng: 77.5946 },
      destination: { lat: 12.9352, lng: 77.6245 },
      stops: [
        { lat: 12.96, lng: 77.6 },
        { lat: 12.95, lng: 77.61 },
        { lat: 12.94, lng: 77.62 },
        { lat: 12.938, lng: 77.622 },
      ],
      category: VehicleCategoryCode.MINI,
    });
    expect(tooManyStops.success).toBe(false);

    expect(
      fareQuoteRequestSchema.safeParse({
        pickup: { lat: 12.97, lng: 77.59 },
        destination: { lat: 12.93, lng: 77.62 },
        category: VehicleCategoryCode.BIKE,
        lockSeconds: 30,
      }).success,
    ).toBe(false);
  });

  it('validates createRideSchema coordinates, seat counts, cancel reason & 4-digit ride OTP', () => {
    expect(
      createRideSchema.safeParse({
        pickup: { lat: 95, lng: 77.59 },
        destination: { lat: 12.93, lng: 77.62 },
        category: VehicleCategoryCode.EV,
        paymentMethod: PaymentMethod.WALLET,
      }).success,
    ).toBe(false);

    expect(
      createRideSchema.safeParse({
        pickup: { lat: 12.97, lng: 77.59 },
        destination: { lat: 12.93, lng: 77.62 },
        category: VehicleCategoryCode.XL,
        paymentMethod: PaymentMethod.UPI,
        passengerSeats: 7,
      }).success,
    ).toBe(false);

    expect(cancelRideSchema.safeParse({ reason: 'ok' }).success).toBe(false);
    expect(cancelRideSchema.safeParse({ reason: 'Driver delayed > 10 minutes' }).success).toBe(
      true,
    );
    expect(verifyRideOtpSchema.safeParse({ otp: '4821' }).success).toBe(true);
    expect(verifyRideOtpSchema.safeParse({ otp: '123456' }).success).toBe(false);
  });
});

describe('@yatri/validation payment, wallet, rewards & subscriptions', () => {
  it('enforces integer paise, min/max bounds, and allowed topup providers', () => {
    expect(
      walletTopupSchema.safeParse({
        amountPaise: 5000,
        provider: PaymentMethod.RAZORPAY,
        idempotencyKey: 'idem_12345678',
      }).success,
    ).toBe(true);

    expect(
      walletTopupSchema.safeParse({
        amountPaise: 4999,
        provider: PaymentMethod.UPI,
        idempotencyKey: 'idem_12345678',
      }).success,
    ).toBe(false);

    expect(
      walletTopupSchema.safeParse({
        amountPaise: 50000,
        provider: PaymentMethod.CASH,
        idempotencyKey: 'idem_12345678',
      }).success,
    ).toBe(false);

    expect(
      walletTopupSchema.safeParse({
        amountPaise: 100.5,
        provider: PaymentMethod.UPI,
        idempotencyKey: 'idem_12345678',
      }).success,
    ).toBe(false);
  });

  it('validates refunds, reward redemptions (>=40 pts), and subscriptions', () => {
    expect(
      refundRequestSchema.safeParse({
        paymentId: 'pay_8491',
        amountPaise: 0,
        reason: 'Toll mismatch',
      }).success,
    ).toBe(false);

    expect(redeemRewardsSchema.safeParse({ points: 39 }).success).toBe(false);
    expect(redeemRewardsSchema.safeParse({ points: 40 }).success).toBe(true);
    expect(
      subscriptionPurchaseSchema.safeParse({
        planType: SubscriptionPlanType.STUDENT,
        paymentMethod: PaymentMethod.UPI,
        studentVerifiedEmail: 'student@rvce.edu.in',
      }).success,
    ).toBe(true);
  });
});

describe('@yatri/validation driver KYC, vehicles, fleet & mobility schemas', () => {
  it('enforces IFSC regex, bank account length, and HTTPS KYC document URLs', () => {
    expect(
      driverOnboardSchema.safeParse({
        licenceNumber: 'KA0320220012345',
        licenceExpiresAtIso: '2030-01-01T00:00:00.000Z',
        bankAccountNumber: '123456789012',
        bankIfsc: 'HDFC0001234',
      }).success,
    ).toBe(true);

    expect(
      driverOnboardSchema.safeParse({
        licenceNumber: 'KA0320220012345',
        licenceExpiresAtIso: '2030-01-01T00:00:00.000Z',
        bankIfsc: 'INVALID',
      }).success,
    ).toBe(false);

    expect(
      uploadDriverDocumentSchema.safeParse({
        docType: 'DRIVING_LICENCE',
        documentUrl: 'http://insecure.example.com/dl.pdf',
        mimeType: 'application/pdf',
      }).success,
    ).toBe(false);

    expect(
      uploadDriverDocumentSchema.safeParse({
        docType: 'DRIVING_LICENCE',
        documentUrl: 'https://cdn.yatri.in/docs/dl.png',
        mimeType: 'image/png',
      }).success,
    ).toBe(true);

    expect(driverPayoutRequestSchema.safeParse({ amountPaise: 9999 }).success).toBe(false);
    expect(driverPayoutRequestSchema.safeParse({ amountPaise: 10000 }).success).toBe(true);
  });

  it('validates vehicle year/capacity, fleet city codes, fuel expenses, parcels, commutes & trip sharing', () => {
    expect(
      createVehicleSchema.safeParse({
        registrationNumber: 'KA05EV9001',
        category: VehicleCategoryCode.EV,
        make: 'Tata',
        model: 'Tiago EV',
        year: 2025,
        color: 'Lime',
        capacity: 4,
        isEv: true,
        insuranceExpiresAtIso: '2027-06-01T00:00:00.000Z',
      }).success,
    ).toBe(true);

    expect(
      createFleetSchema.safeParse({ name: 'Deccan EV', cityCode: 'XYZ', registrationCode: 'F001' })
        .success,
    ).toBe(false);

    expect(
      fuelExpenseSchema.safeParse({
        vehicleId: 'veh_1',
        energyType: 'EV_CHARGING',
        units: 24.5,
        costPaise: 29400,
        vendorName: 'BESCOM FastCharger',
      }).success,
    ).toBe(true);

    expect(
      parcelDeliverySchema.safeParse({
        senderName: 'Riya',
        senderPhone: '9876543210',
        receiverName: 'Kabir',
        receiverPhone: '9876543211',
        pickup: { lat: 12.97, lng: 77.59 },
        dropoff: { lat: 12.95, lng: 77.61 },
        size: ParcelSize.MEDIUM,
        weightKg: 20,
        confirmedNoProhibitedItems: true,
      }).success,
    ).toBe(false);

    expect(
      recurringCommuteSchema.safeParse({
        title: 'Office Loop',
        pickup: { lat: 12.97, lng: 77.59 },
        destination: { lat: 12.93, lng: 77.62 },
        daysOfWeek: [1, 2, 3, 4, 5],
        pickupTimeLocal: '25:00',
        commuteType: 'OFFICE',
      }).success,
    ).toBe(false);

    expect(
      campusVerificationSchema.safeParse({
        campusId: 'blr-rvce',
        collegeEmail: 'ananya@rvce.edu.in',
        studentIdNumber: '1RV23CS001',
        graduationYear: 2027,
      }).success,
    ).toBe(true);

    expect(createTripShareSchema.safeParse({ rideId: 'ride_1', ttlMinutes: 5 }).success).toBe(
      false,
    );
    expect(aiAssistantQuerySchema.safeParse({ message: '   ' }).success).toBe(false);
  });
});
