import type { GeoPoint, PaymentMethod, RideStatus, VehicleCategoryCode } from '@yatri/types';

export interface RideStatusLogEntry {
  fromStatus: RideStatus | null;
  toStatus: RideStatus;
  actorId?: string;
  note?: string;
  createdAtIso: string;
}

export interface RideRecord {
  id: string;
  passengerId: string;
  driverId?: string | null;
  vehicleId?: string | null;
  category: VehicleCategoryCode;
  status: RideStatus;
  tripTag: 'STANDARD' | 'AIRPORT' | 'RAILWAY' | 'CAMPUS' | 'NIGHTGUARD';
  paymentMethod: PaymentMethod;
  pickup: GeoPoint;
  destination: GeoPoint;
  stops: GeoPoint[];
  isRoundTrip: boolean;
  scheduledForIso?: string | null;
  passengerSeats: number;
  poolGroupId?: string | null;
  guestRider?: { name: string; phone: string } | null;
  rideOtp: string;
  estimatedDistanceKm: number;
  estimatedDurationMin: number;
  lockedFarePaise: number;
  finalFarePaise?: number | null;
  cancellationFeePaise: number;
  idempotencyKey?: string | null;
  fareLockQuoteId?: string | null;
  statusHistory: RideStatusLogEntry[];
  createdAtIso: string;
  startedAtIso?: string | null;
  completedAtIso?: string | null;
  cancelledAtIso?: string | null;
  cancellationReason?: string | null;
}
