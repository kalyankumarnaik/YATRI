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
