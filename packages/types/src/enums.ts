export const UserRole = {
  PASSENGER: 'PASSENGER',
  DRIVER: 'DRIVER',
  FLEET_MANAGER: 'FLEET_MANAGER',
  SUPPORT_AGENT: 'SUPPORT_AGENT',
  ADMIN: 'ADMIN',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ALL_USER_ROLES: readonly UserRole[] = Object.values(UserRole);

export const RideStatus = {
  REQUESTED: 'REQUESTED',
  MATCHING: 'MATCHING',
  DRIVER_ASSIGNED: 'DRIVER_ASSIGNED',
  DRIVER_ARRIVING: 'DRIVER_ARRIVING',
  DRIVER_ARRIVED: 'DRIVER_ARRIVED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
  NO_DRIVER_AVAILABLE: 'NO_DRIVER_AVAILABLE',
} as const;
export type RideStatus = (typeof RideStatus)[keyof typeof RideStatus];

export const TERMINAL_RIDE_STATUSES: readonly RideStatus[] = [
  RideStatus.COMPLETED,
  RideStatus.CANCELLED,
  RideStatus.EXPIRED,
  RideStatus.NO_DRIVER_AVAILABLE,
];

export const ACTIVE_RIDE_STATUSES: readonly RideStatus[] = [
  RideStatus.REQUESTED,
  RideStatus.MATCHING,
  RideStatus.DRIVER_ASSIGNED,
  RideStatus.DRIVER_ARRIVING,
  RideStatus.DRIVER_ARRIVED,
  RideStatus.IN_PROGRESS,
];

export const VehicleCategoryCode = {
  BIKE: 'BIKE',
  AUTO: 'AUTO',
  MINI: 'MINI',
  PRIME: 'PRIME',
  XL: 'XL',
  EV: 'EV',
  POOL: 'POOL',
  EXPRESS: 'EXPRESS',
  CAMPUS: 'CAMPUS',
} as const;
export type VehicleCategoryCode = (typeof VehicleCategoryCode)[keyof typeof VehicleCategoryCode];

export const ALL_VEHICLE_CATEGORIES: readonly VehicleCategoryCode[] =
  Object.values(VehicleCategoryCode);

export const PaymentMethod = {
  RAZORPAY: 'RAZORPAY',
  UPI: 'UPI',
  WALLET: 'WALLET',
  CASH: 'CASH',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const PaymentStatus = {
  PENDING: 'PENDING',
  AUTHORIZED: 'AUTHORIZED',
  CAPTURED: 'CAPTURED',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
  PARTIALLY_REFUNDED: 'PARTIALLY_REFUNDED',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const VerificationStatus = {
  PENDING: 'PENDING',
  UNDER_REVIEW: 'UNDER_REVIEW',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
} as const;
export type VerificationStatus = (typeof VerificationStatus)[keyof typeof VerificationStatus];

export const SubscriptionPlanType = {
  DAILY: 'DAILY',
  WEEKLY: 'WEEKLY',
  MONTHLY: 'MONTHLY',
  STUDENT: 'STUDENT',
  OFFICE_COMMUTE: 'OFFICE_COMMUTE',
  FAMILY: 'FAMILY',
} as const;
export type SubscriptionPlanType = (typeof SubscriptionPlanType)[keyof typeof SubscriptionPlanType];

export const TicketStatus = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  WAITING_ON_USER: 'WAITING_ON_USER',
  ESCALATED: 'ESCALATED',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;
export type TicketStatus = (typeof TicketStatus)[keyof typeof TicketStatus];

export const TicketPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;
export type TicketPriority = (typeof TicketPriority)[keyof typeof TicketPriority];

export const TicketCategory = {
  RIDE_DISPUTE: 'RIDE_DISPUTE',
  LOST_ITEM: 'LOST_ITEM',
  REFUND_REQUEST: 'REFUND_REQUEST',
  PASSENGER_COMPLAINT: 'PASSENGER_COMPLAINT',
  DRIVER_COMPLAINT: 'DRIVER_COMPLAINT',
  SAFETY_ESCALATION: 'SAFETY_ESCALATION',
  PARCEL_ISSUE: 'PARCEL_ISSUE',
  ACCOUNT_SUPPORT: 'ACCOUNT_SUPPORT',
} as const;
export type TicketCategory = (typeof TicketCategory)[keyof typeof TicketCategory];

export const ParcelSize = {
  SMALL: 'SMALL',
  MEDIUM: 'MEDIUM',
  LARGE: 'LARGE',
} as const;
export type ParcelSize = (typeof ParcelSize)[keyof typeof ParcelSize];

export const SafetyAlertType = {
  SOS: 'SOS',
  ROUTE_DEVIATION: 'ROUTE_DEVIATION',
  UNUSUAL_INACTIVITY: 'UNUSUAL_INACTIVITY',
  NIGHTGUARD_MISSED_CHECKIN: 'NIGHTGUARD_MISSED_CHECKIN',
  DRIVER_EMERGENCY: 'DRIVER_EMERGENCY',
} as const;
export type SafetyAlertType = (typeof SafetyAlertType)[keyof typeof SafetyAlertType];

export const IncidentSeverity = {
  LOW: 'LOW',
  MODERATE: 'MODERATE',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;
export type IncidentSeverity = (typeof IncidentSeverity)[keyof typeof IncidentSeverity];
