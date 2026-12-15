import type { RideStatus, SafetyAlertType, UserRole, VehicleCategoryCode } from './enums.js';

export interface GeoPoint {
  lat: number;
  lng: number;
  address?: string;
  landmark?: string;
}

export interface RouteStopInput {
  order: number;
  location: GeoPoint;
}

/**
 * All monetary figures in YATRI are stored and computed in integer minor units (paise, 1 INR = 100 paise).
 */
export interface FareBreakdown {
  currency: 'INR';
  baseFarePaise: number;
  distanceFarePaise: number;
  durationFarePaise: number;
  waitingFarePaise: number;
  surgeMultiplierBps: number; // basis points: 10000 = 1.00x
  surgeAmountPaise: number;
  platformFeePaise: number;
  taxPaise: number;
  discountPaise: number;
  subscriptionDiscountPaise: number;
  totalPaise: number;
  cancellationFeeEstimatePaise: number;
}

export interface FareLockQuote {
  quoteId: string;
  passengerId: string;
  category: VehicleCategoryCode;
  pickup: GeoPoint;
  destination: GeoPoint;
  estimatedDistanceKm: number;
  estimatedDurationMin: number;
  breakdown: FareBreakdown;
  lockedAtIso: string;
  expiresAtIso: string;
  ttlSeconds: number;
  signature: string;
  adjustmentNotice: string;
}

export interface SmartMatchFactorScores {
  proximityScore: number;
  etaScore: number;
  acceptanceScore: number;
  workloadFairnessScore: number;
  preferenceScore: number;
  reliabilityScore: number;
}

export interface SmartMatchCandidate {
  driverId: string;
  vehicleId: string;
  category: VehicleCategoryCode;
  location: GeoPoint;
  distanceKm: number;
  etaMinutes: number;
  acceptanceRate: number;
  completedRidesToday: number;
  rating: number;
  capacity: number;
  isAvailable: boolean;
  isEv: boolean;
  supportsPool: boolean;
  preferredZones?: string[];
}

export interface SmartMatchResult {
  driverId: string;
  vehicleId: string;
  totalScore: number;
  rank: number;
  estimatedPickupMinutes: number;
  factors: SmartMatchFactorScores;
  usedFallback: boolean;
  explanation: string;
}

export interface PoolCompatibilityResult {
  compatible: boolean;
  overlapRatio: number;
  additionalDetourMinutes: number;
  sharedDistanceKm: number;
  passengerFareSplitBps: number;
  reason: string;
}

export interface DriverTelemetryEvent {
  driverId: string;
  rideId?: string;
  lat: number;
  lng: number;
  headingDeg: number;
  speedKmh: number;
  accuracyMeters: number;
  isSimulated: boolean;
  recordedAtIso: string;
}

export interface RideStatusUpdateEvent {
  rideId: string;
  previousStatus: RideStatus;
  status: RideStatus;
  etaMinutes?: number;
  updatedAtIso: string;
  note?: string;
}

export interface SafetyAlertEvent {
  incidentId: string;
  rideId: string;
  type: SafetyAlertType;
  isSimulatedDispatch: boolean;
  message: string;
  createdAtIso: string;
}

export interface SocketEventMap {
  'driver:location': DriverTelemetryEvent;
  'ride:status': RideStatusUpdateEvent;
  'ride:offer': {
    rideId: string;
    category: VehicleCategoryCode;
    pickup: GeoPoint;
    destination: GeoPoint;
    estimatedFarePaise: number;
    expiresAtIso: string;
  };
  'ride:message': {
    id: string;
    rideId: string;
    senderId: string;
    senderRole: UserRole;
    body: string;
    createdAtIso: string;
  };
  'safety:alert': SafetyAlertEvent;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiErrorPayload {
  statusCode: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
  requestId?: string;
  timestamp: string;
}

export interface AuditMetadata {
  actorId?: string;
  actorRole?: UserRole;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
}
