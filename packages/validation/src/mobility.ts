import { z } from 'zod';
import {
  IncidentSeverity,
  ParcelSize,
  SafetyAlertType,
  TicketCategory,
  TicketPriority,
} from '@yatri/types';
import { geoPointSchema } from './rides.js';

export const parcelDeliverySchema = z.object({
  senderName: z.string().trim().min(2).max(100),
  senderPhone: z.string().trim().min(10).max(15),
  receiverName: z.string().trim().min(2).max(100),
  receiverPhone: z.string().trim().min(10).max(15),
  pickup: geoPointSchema,
  dropoff: geoPointSchema,
  size: z.nativeEnum(ParcelSize),
  weightKg: z.number().positive().max(15, 'Parcel weight cannot exceed 15 kg'),
  instructions: z.string().trim().max(300).optional(),
  confirmedNoProhibitedItems: z.literal(true, {
    message: 'Must confirm parcel contains no prohibited items',
  }),
});

export const recurringCommuteSchema = z.object({
  title: z.string().trim().min(2).max(80),
  pickup: geoPointSchema,
  destination: geoPointSchema,
  daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  pickupTimeLocal: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM'),
  commuteType: z.enum(['OFFICE', 'COLLEGE']),
  exceptionDatesIso: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).default([]),
});

export const campusVerificationSchema = z.object({
  campusId: z.string().min(3),
  collegeEmail: z.string().trim().email().toLowerCase(),
  studentIdNumber: z.string().trim().min(3).max(40),
  graduationYear: z.number().int().min(2025).max(2035),
});

export const safetyIncidentSchema = z.object({
  rideId: z.string().min(4),
  alertType: z.nativeEnum(SafetyAlertType),
  severity: z.nativeEnum(IncidentSeverity).default(IncidentSeverity.HIGH),
  description: z.string().trim().min(5).max(500),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const supportTicketSchema = z.object({
  rideId: z.string().optional(),
  category: z.nativeEnum(TicketCategory),
  priority: z.nativeEnum(TicketPriority).default(TicketPriority.MEDIUM),
  subject: z.string().trim().min(4).max(150),
  description: z.string().trim().min(10).max(2000),
});

export const aiAssistantQuerySchema = z.object({
  message: z.string().trim().min(1).max(1000),
  currentCity: z.string().trim().max(50).optional(),
  confirmActionId: z.string().optional(),
});

export const dispatchNotificationSchema = z.object({
  userId: z.string().min(3),
  channel: z.enum(['IN_APP', 'EMAIL', 'SMS', 'PUSH']).default('IN_APP'),
  category: z.enum([
    'RIDE_CONFIRMED',
    'DRIVER_ASSIGNED',
    'DRIVER_ARRIVED',
    'RIDE_COMPLETED',
    'PAYMENT_CONFIRMED',
    'SUBSCRIPTION_EXPIRY',
    'COMMUTE_REMINDER',
    'SAFETY_ALERT',
    'DOCUMENT_EXPIRY',
    'SUPPORT_UPDATE',
  ]),
  title: z.string().trim().min(2).max(120),
  body: z.string().trim().min(2).max(500),
  recipientAddress: z.string().trim().max(120).optional(),
  deduplicationKey: z.string().trim().min(4).max(120).optional(),
});

export const driverOnboardSchema = z.object({
  licenceNumber: z.string().trim().min(6).max(32),
  licenceExpiresAtIso: z.string().datetime(),
  bankAccountNumber: z
    .string()
    .trim()
    .regex(/^\d{9,18}$/, 'Bank account must be 9-18 digits')
    .optional(),
  bankIfsc: z
    .string()
    .trim()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC format')
    .optional(),
  upiVpa: z.string().trim().max(64).optional(),
});

export const uploadDriverDocumentSchema = z.object({
  docType: z.enum([
    'DRIVING_LICENCE',
    'VEHICLE_RC',
    'INSURANCE',
    'POLICE_CLEARANCE',
    'AADHAAR_MASKED',
  ]),
  documentUrl: z
    .string()
    .trim()
    .url()
    .refine(
      (url) => url.startsWith('https://') || url.startsWith('http://localhost/'),
      'Document URL must use HTTPS',
    ),
  mimeType: z.enum(['application/pdf', 'image/jpeg', 'image/png']),
  expiresAtIso: z.string().datetime().optional(),
});

export const driverAvailabilitySchema = z.object({
  isOnline: z.boolean(),
  isAvailable: z.boolean().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const reviewDriverKycSchema = z.object({
  status: z.enum(['VERIFIED', 'REJECTED', 'UNDER_REVIEW']),
  note: z.string().trim().max(300).optional(),
});

export const driverPayoutRequestSchema = z.object({
  amountPaise: z.number().int().min(10_000, 'Minimum withdrawal is ₹100 (10000 paise)'),
});

export const createVehicleSchema = z.object({
  registrationNumber: z.string().trim().min(5).max(20),
  category: z.enum(['BIKE', 'AUTO', 'MINI', 'PRIME', 'XL', 'EV', 'POOL', 'EXPRESS', 'CAMPUS']),
  make: z.string().trim().min(2).max(50),
  model: z.string().trim().min(1).max(60),
  year: z.number().int().min(2012).max(2027),
  color: z.string().trim().min(2).max(30),
  capacity: z.number().int().min(1).max(8),
  isEv: z.boolean().default(false),
  supportsPool: z.boolean().default(false),
  insuranceExpiresAtIso: z.string().datetime(),
  fleetId: z.string().optional(),
});

export const createFleetSchema = z.object({
  name: z.string().trim().min(3).max(100),
  cityCode: z.enum(['BLR', 'DEL', 'HYD', 'MUM', 'PUN', 'CHN']),
  registrationCode: z.string().trim().min(4).max(32),
});

export const assignFleetMemberSchema = z.object({
  driverUserId: z.string().min(3),
  vehicleId: z.string().min(3).optional(),
});

export const maintenanceRecordSchema = z.object({
  vehicleId: z.string().min(3),
  serviceType: z.string().trim().min(3).max(100),
  costPaise: z.number().int().min(0).max(5_000_000),
  scheduledDateIso: z.string().datetime(),
  notes: z.string().trim().max(300).optional(),
});

export const fuelExpenseSchema = z.object({
  vehicleId: z.string().min(3),
  energyType: z.enum(['PETROL', 'DIESEL', 'CNG', 'EV_CHARGING']),
  units: z.number().positive().max(1000),
  costPaise: z.number().int().min(100).max(1_000_000),
  vendorName: z.string().trim().min(2).max(100),
  recordedAtIso: z.string().datetime().optional(),
});

export const createTripShareSchema = z.object({
  rideId: z.string().min(4),
  ttlMinutes: z.number().int().min(15).max(360).default(120),
  recipientLabel: z.string().trim().min(2).max(80).default('Trusted Contact'),
});

export const nightGuardCheckInSchema = z.object({
  rideId: z.string().min(4),
  status: z.enum(['SAFE', 'NEED_SUPPORT']),
  note: z.string().trim().max(240).optional(),
});
