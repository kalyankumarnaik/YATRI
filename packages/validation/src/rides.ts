import { z } from 'zod';
import { PaymentMethod, VehicleCategoryCode } from '@yatri/types';

export const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().trim().max(300).optional(),
  landmark: z.string().trim().max(150).optional(),
});

export const fareQuoteRequestSchema = z.object({
  pickup: geoPointSchema,
  destination: geoPointSchema,
  stops: z.array(geoPointSchema).max(3).optional(),
  category: z.nativeEnum(VehicleCategoryCode),
  promoCode: z.string().trim().max(30).optional(),
  lockSeconds: z.number().int().min(60).max(600).optional(),
  isRoundTrip: z.boolean().optional(),
});

export const createRideSchema = z.object({
  pickup: geoPointSchema,
  destination: geoPointSchema,
  stops: z.array(geoPointSchema).max(3).optional(),
  category: z.nativeEnum(VehicleCategoryCode),
  paymentMethod: z.nativeEnum(PaymentMethod),
  fareLockQuoteId: z.string().min(6).optional(),
  scheduledForIso: z.string().datetime().optional(),
  isRoundTrip: z.boolean().default(false),
  tripTag: z.enum(['STANDARD', 'AIRPORT', 'RAILWAY', 'CAMPUS', 'NIGHTGUARD']).default('STANDARD'),
  passengerSeats: z.number().int().min(1).max(6).default(1),
  guestRider: z
    .object({
      name: z.string().trim().min(2).max(80),
      phone: z.string().trim().min(10).max(15),
    })
    .optional(),
  promoCode: z.string().trim().max(30).optional(),
  idempotencyKey: z.string().min(8).max(80).optional(),
});

export const cancelRideSchema = z.object({
  reason: z.string().trim().min(3).max(250),
});

export const verifyRideOtpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Ride verification OTP must be 4 digits'),
});

export const dispatchRideSchema = z.object({
  rideId: z.string().min(3),
  preferEv: z.boolean().optional(),
  autoAssign: z.boolean().optional().default(false),
  timeoutSeconds: z.number().int().min(10).max(180).optional(),
  maxRadiusKm: z.number().min(1).max(35).optional(),
  demandLevel: z.enum(['LOW', 'NORMAL', 'HIGH']).optional(),
  excludeDriverIds: z.array(z.string().min(1)).optional(),
});

export const acceptOfferSchema = z.object({
  rideId: z.string().min(3),
  driverId: z.string().min(1).optional(),
  vehicleId: z.string().min(1).optional(),
});

export const rejectOfferSchema = z.object({
  rideId: z.string().min(3),
  driverId: z.string().min(1).optional(),
  reason: z.string().max(240).optional(),
});

export const reassignRideSchema = z.object({
  rideId: z.string().min(3),
  timedOutDriverId: z.string().min(1).optional(),
  autoAssign: z.boolean().optional(),
  reason: z.string().max(240).optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(600),
});

export const driverTelemetrySchema = z.object({
  rideId: z.string().min(3).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  headingDeg: z.number().min(0).max(360).default(0),
  speedKmh: z.number().min(0).max(160).default(24),
  accuracyMeters: z.number().min(1).max(500).default(12),
  isSimulated: z.boolean().default(false),
});
