import type { SmartMatchFactorScores } from '@yatri/types';

export type DispatchOfferStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'TIMEOUT' | 'SUPERSEDED';

export interface DispatchOffer {
  offerId: string;
  rideId: string;
  driverId: string;
  vehicleId: string;
  rank: number;
  score: number;
  estimatedPickupMinutes: number;
  factors: SmartMatchFactorScores;
  usedFallback: boolean;
  explanation: string;
  status: DispatchOfferStatus;
  createdAtIso: string;
  expiresAtIso: string;
  respondedAtIso?: string | null;
}

export interface DispatchSummary {
  rideId: string;
  rideStatus: string;
  assignedDriverId: string | null;
  activeOffer: DispatchOffer | null;
  offers: DispatchOffer[];
  excludedDriverIds: string[];
  lockOwnerRideId?: string | null;
}
