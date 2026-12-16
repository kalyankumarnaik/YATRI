import { create } from 'zustand';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { type FareBreakdown, PaymentMethod, RideStatus, VehicleCategoryCode } from '@yatri/types';

export interface ClientGeoPoint {
  lat: number;
  lng: number;
  address: string;
}

export interface ClientRideMessage {
  id: string;
  senderRole: string;
  content: string;
  createdAtIso: string;
}

export interface ClientRideRecord {
  id: string;
  category: VehicleCategoryCode;
  status: RideStatus;
  tripTag: 'STANDARD' | 'AIRPORT' | 'RAILWAY' | 'CAMPUS' | 'NIGHTGUARD';
  paymentMethod: PaymentMethod;
  pickup: ClientGeoPoint;
  destination: ClientGeoPoint;
  stops: ClientGeoPoint[];
  isRoundTrip: boolean;
  scheduledForIso?: string | null;
  guestRider?: { name: string; phone: string } | null;
  rideOtp: string;
  estimatedDistanceKm: number;
  estimatedDurationMin: number;
  lockedFarePaise: number;
  finalFarePaise?: number | null;
  cancellationFeePaise: number;
  driverId?: string | null;
  driverName?: string | null;
  driverExplanation?: string | null;
  isSimulated: boolean;
  createdAtIso: string;
  rating?: number | null;
  feedback?: string | null;
  messages: ClientRideMessage[];
}

interface RidesState {
  rides: ClientRideRecord[];
  upsertRide: (ride: ClientRideRecord) => void;
  updateRideStatus: (rideId: string, status: RideStatus, patch?: Partial<ClientRideRecord>) => void;
  appendMessage: (rideId: string, msg: ClientRideMessage) => void;
  getRide: (rideId: string) => ClientRideRecord | undefined;
}

export function estimateClientDistanceKm(a: ClientGeoPoint, b: ClientGeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const km = 2 * r * Math.asin(Math.sqrt(s));
  return Number(Math.max(1.2, km).toFixed(2));
}

export function buildPreviewBreakdown(
  category: VehicleCategoryCode,
  distanceKm: number,
  durationMin: number,
  isRoundTrip: boolean,
  promoCode?: string,
): FareBreakdown {
  const cfg = VEHICLE_CATEGORIES[category];
  const baseFarePaise = cfg.baseFarePaise;
  const distanceFarePaise = Math.round(distanceKm * cfg.perKmPaise);
  const durationFarePaise = Math.round(durationMin * cfg.perMinutePaise);
  const raw = Math.max(cfg.minimumFarePaise, baseFarePaise + distanceFarePaise + durationFarePaise);
  const subtotal = isRoundTrip ? Math.round(raw * 1.9) : raw;
  const promoPct = promoCode?.trim().toUpperCase() === 'YATRIGREEN' ? 15 : 0;
  const discountPaise = promoPct > 0 ? Math.min(5000, Math.round((subtotal * promoPct) / 100)) : 0;
  const afterDiscount = Math.max(0, subtotal - discountPaise);
  const platformFeePaise = Math.round(afterDiscount * 0.05);
  const taxPaise = Math.round((afterDiscount + platformFeePaise) * 0.05);
  return {
    currency: 'INR',
    baseFarePaise,
    distanceFarePaise,
    durationFarePaise,
    waitingFarePaise: 0,
    surgeMultiplierBps: 10000,
    surgeAmountPaise: 0,
    platformFeePaise,
    taxPaise,
    discountPaise,
    subscriptionDiscountPaise: 0,
    totalPaise: afterDiscount + platformFeePaise + taxPaise,
    cancellationFeeEstimatePaise: cfg.cancellationFeePaise,
  };
}

const INITIAL_DEMO_RIDES: ClientRideRecord[] = [
  {
    id: 'ride-demo-blr-101',
    category: VehicleCategoryCode.EV,
    status: RideStatus.COMPLETED,
    tripTag: 'STANDARD',
    paymentMethod: PaymentMethod.WALLET,
    pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road Metro Station, Bengaluru' },
    destination: { lat: 12.9352, lng: 77.6245, address: 'Koramangala 4th Block, Bengaluru' },
    stops: [],
    isRoundTrip: false,
    rideOtp: '4821',
    estimatedDistanceKm: 5.4,
    estimatedDurationMin: 18,
    lockedFarePaise: 14800,
    finalFarePaise: 14800,
    cancellationFeePaise: 0,
    driverId: 'sim-drv-1',
    driverName: 'Vikram S. (Simulated Captain)',
    driverExplanation: 'Ranked #1 (0.91): 0.6 km away, ~3 min ETA, 94% acceptance.',
    isSimulated: true,
    createdAtIso: '2026-12-15T09:15:00.000Z',
    rating: 5,
    feedback: 'Smooth electric ride and punctual pickup.',
    messages: [],
  },
];

export const useRidesStore = create<RidesState>((set, get) => ({
  rides: INITIAL_DEMO_RIDES,
  upsertRide: (ride) =>
    set((state) => {
      const idx = state.rides.findIndex((r) => r.id === ride.id);
      if (idx === -1) {
        return { rides: [ride, ...state.rides] };
      }
      const next = [...state.rides];
      next[idx] = ride;
      return { rides: next };
    }),
  updateRideStatus: (rideId, status, patch = {}) =>
    set((state) => ({
      rides: state.rides.map((r) => (r.id === rideId ? { ...r, status, ...patch } : r)),
    })),
  appendMessage: (rideId, msg) =>
    set((state) => ({
      rides: state.rides.map((r) =>
        r.id === rideId ? { ...r, messages: [...r.messages, msg] } : r,
      ),
    })),
  getRide: (rideId) => get().rides.find((r) => r.id === rideId),
}));
