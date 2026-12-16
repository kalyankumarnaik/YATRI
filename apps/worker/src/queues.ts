import type { VehicleCategoryCode } from '@yatri/types';
import type { NotificationDispatchRequest } from '@yatri/notifications';

export const YATRI_QUEUES = {
  MATCHING_TIMEOUT: 'yatri.matching.timeout',
  FARELOCK_EXPIRY: 'yatri.farelock.expiry',
  COMMUTE_TRIGGERS: 'yatri.commute.triggers',
  TELEMETRY_SIMULATION: 'yatri.telemetry.simulation',
  CARBON_REPORTS: 'yatri.carbon.reports',
  DOCUMENT_EXPIRY: 'yatri.documents.expiry',
  NOTIFICATIONS_DISPATCH: 'yatri.notifications.dispatch',
} as const;

export type YatriQueueName = (typeof YATRI_QUEUES)[keyof typeof YATRI_QUEUES];

export interface MatchingTimeoutJob {
  rideId: string;
  timedOutDriverId: string;
  attempt: number;
  maxAttempts: number;
}

export interface FareLockExpiryJob {
  quoteId: string;
  passengerId: string;
  expiresAtIso: string;
  nowIso?: string;
}

export interface CommuteTriggerJob {
  commuteId: string;
  passengerId: string;
  dateIso: string;
  exceptionDatesIso: string[];
  pickupTimeLocal: string;
}

export interface TelemetrySimulationJob {
  rideId: string;
  driverId: string;
  start: { lat: number; lng: number };
  end: { lat: number; lng: number };
  stepIndex: number;
  totalSteps: number;
}

export interface CarbonReportJob {
  userId: string;
  monthKey: string;
  trips: Array<{ category: VehicleCategoryCode; distanceKm: number }>;
}

export interface DocumentExpiryJob {
  driverId: string;
  documentType: string;
  expiresAtIso: string;
  nowIso?: string;
  warnWindowDays?: number;
}

export type NotificationDispatchJob = NotificationDispatchRequest;
