'use client';

import { useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  Compass,
  KeyRound,
  Navigation,
  Power,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { RideStatus } from '@yatri/types';
import { formatInrFromPaise } from '@yatri/utils/currency';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  StatCard,
  YatriMap,
  useToast,
} from '@yatri/ui';

interface DispatchRequest {
  rideId: string;
  passengerMasked: string;
  pickupAddress: string;
  dropAddress: string;
  distanceKm: number;
  estimatedFarePaise: number;
  expectedOtp: string;
  smartMatchReason: string;
}

const SAMPLE_DISPATCH: DispatchRequest = {
  rideId: 'ride-dispatch-blr-88',
  passengerMasked: 'Ananya R. (4.92 ★)',
  pickupAddress: 'MG Road Metro Gate 2, Bengaluru',
  dropAddress: 'Koramangala 4th Block, Bengaluru',
  distanceKm: 5.4,
  estimatedFarePaise: 14_800,
  expectedOtp: '4821',
  smartMatchReason: 'Matched #1 (score 0.92): 0.5 km away, high EV acceptance balance.',
};

const RECOMMENDED_ZONES = [
  {
    id: 'zn-indiranagar',
    name: 'Indiranagar 100ft Rd Corridor',
    demandIndex: 'HIGH (+22% predicted request volume)',
    lat: 12.9784,
    lng: 77.6408,
  },
  {
    id: 'zn-ev-hub',
    name: 'Koramangala BESCOM Fast DC Charging Hub',
    demandIndex: '60kW CCS2 available (planning directory)',
    lat: 12.9345,
    lng: 77.6219,
  },
];

export default function CaptainOperationsPage() {
  const { pushToast } = useToast();
  const [isOnline, setIsOnline] = useState(true);
  const [activeOffer, setActiveOffer] = useState<DispatchRequest | null>(SAMPLE_DISPATCH);
  const [tripStatus, setTripStatus] = useState<RideStatus>(RideStatus.MATCHING);
  const [otpInput, setOtpInput] = useState('');
  const [completedCount, setCompletedCount] = useState(6);
  const [todayEarningsPaise, setTodayEarningsPaise] = useState(98_500);

  const handleToggleOnline = () => {
    const next = !isOnline;
    setIsOnline(next);
    pushToast({
      title: next ? 'Captain Online' : 'Captain Offline',
      description: next
        ? 'You are discoverable by YATRI SmartMatch in your active zone.'
        : 'New dispatch offers paused.',
      tone: 'info',
    });
  };

  const handleAcceptDispatch = () => {
    setTripStatus(RideStatus.DRIVER_ASSIGNED);
    pushToast({
      title: 'Ride Accepted',
      description: `Atomic lock acquired on ${activeOffer?.rideId}. Navigate to pickup.`,
      tone: 'success',
    });
  };

  const handleRejectDispatch = () => {
    setActiveOffer(null);
    setTripStatus(RideStatus.MATCHING);
    pushToast({
      title: 'Dispatch Declined',
      description: 'SmartMatch automatically reassigned request to next eligible captain.',
      tone: 'info',
    });
  };

  const handleStartWithOtp = () => {
    if (!activeOffer) return;
    if (otpInput.trim() !== activeOffer.expectedOtp) {
      pushToast({
        title: 'Invalid Passenger OTP',
        description: `Ask passenger for the 4-digit start OTP (preview OTP: ${activeOffer.expectedOtp}).`,
        tone: 'error',
      });
      return;
    }
    setTripStatus(RideStatus.IN_PROGRESS);
    pushToast({
      title: 'OTP Verified — Trip Started',
      description: 'Live telemetry is streaming cleanly to passenger & YATRI Shield.',
      tone: 'success',
    });
  };

  const handleCompleteTrip = () => {
    if (!activeOffer) return;
    setTripStatus(RideStatus.COMPLETED);
    setCompletedCount((c) => c + 1);
    setTodayEarningsPaise((prev) => prev + Math.round(activeOffer.estimatedFarePaise * 0.85));
    pushToast({
      title: 'Trip Completed',
      description: 'Net captain earnings credited to daily payout ledger.',
      tone: 'success',
    });
  };

  const mapMarkers = [
    ...RECOMMENDED_ZONES.map((z, idx) => ({
      id: z.id,
      point: { lat: z.lat, lng: z.lng },
      label: z.name,
      kind: idx === 0 ? ('heatmap' as const) : ('safe-hub' as const),
      isSimulated: true,
    })),
    ...(activeOffer
      ? [
          {
            id: 'pickup',
            point: { lat: 12.9756, lng: 77.6066 },
            label: `Pickup: ${activeOffer.pickupAddress}`,
            kind: 'pickup' as const,
          },
          {
            id: 'drop',
            point: { lat: 12.9352, lng: 77.6245 },
            label: `Drop: ${activeOffer.dropAddress}`,
            kind: 'destination' as const,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">YATRI Captain Operations</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Live SmartMatch requests, OTP ride initiation, operating zone heatmaps, and EV hubs.
          </p>
        </div>
        <Button
          type="button"
          variant={isOnline ? 'primary' : 'outline'}
          onClick={handleToggleOnline}
        >
          <Power className="h-4 w-4" />
          {isOnline ? 'Go Offline' : 'Go Online'}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Availability"
          value={isOnline ? 'ONLINE' : 'OFFLINE'}
          delta={isOnline ? 'Receiving SmartMatch offers' : 'Paused'}
          deltaTone={isOnline ? 'lime' : 'warning'}
        />
        <StatCard
          label="Today Net Earnings"
          value={formatInrFromPaise(todayEarningsPaise)}
          delta={`${completedCount} trips completed`}
          deltaTone="success"
        />
        <StatCard
          label="Acceptance Rate"
          value="94%"
          delta="Boosts SmartMatch score"
          deltaTone="violet"
        />
        <StatCard
          label="Captain Rating"
          value="4.91 ★"
          delta="Zero safety incidents"
          deltaTone="success"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Incoming & Active Dispatch</CardTitle>
                <Badge variant="lime">{tripStatus.replaceAll('_', ' ')}</Badge>
              </div>
              <CardDescription>
                Accept offers atomically or verify passenger 4-digit OTP at pickup.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!activeOffer ? (
                <div className="space-y-3 rounded-xl border border-dashed border-[var(--yatri-border)] p-6 text-center">
                  <p className="text-sm text-[var(--yatri-muted)]">
                    No active dispatch request currently queued.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActiveOffer(SAMPLE_DISPATCH);
                      setTripStatus(RideStatus.MATCHING);
                    }}
                  >
                    Simulate Incoming SmartMatch Offer
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#C4FA45]/30 bg-[#C4FA45]/5 p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display font-bold">{activeOffer.passengerMasked}</span>
                      <span className="font-display text-lg font-bold text-[#C4FA45]">
                        {formatInrFromPaise(activeOffer.estimatedFarePaise)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[var(--yatri-muted)]">
                      Pickup:{' '}
                      <strong className="text-[var(--yatri-fg)]">
                        {activeOffer.pickupAddress}
                      </strong>
                    </p>
                    <p className="mt-1 text-xs text-[var(--yatri-muted)]">
                      Drop:{' '}
                      <strong className="text-[var(--yatri-fg)]">{activeOffer.dropAddress}</strong>{' '}
                      ({activeOffer.distanceKm} km)
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-[#7965F5]">
                      <Sparkles className="h-3.5 w-3.5" /> {activeOffer.smartMatchReason}
                    </p>
                  </div>

                  {tripStatus === RideStatus.MATCHING && (
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        className="flex-1"
                        disabled={!isOnline}
                        onClick={handleAcceptDispatch}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Accept Ride
                      </Button>
                      <Button type="button" variant="outline" onClick={handleRejectDispatch}>
                        <XCircle className="h-4 w-4" /> Decline
                      </Button>
                    </div>
                  )}

                  {tripStatus === RideStatus.DRIVER_ASSIGNED && (
                    <Button
                      type="button"
                      variant="primary"
                      className="w-full"
                      onClick={() => setTripStatus(RideStatus.DRIVER_ARRIVED)}
                    >
                      <Navigation className="h-4 w-4" /> Mark Arrived at Pickup
                    </Button>
                  )}

                  {tripStatus === RideStatus.DRIVER_ARRIVED && (
                    <div className="flex gap-2">
                      <Input
                        aria-label="Passenger 4-digit OTP"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder={`Enter OTP (${activeOffer.expectedOtp})`}
                      />
                      <Button type="button" variant="primary" onClick={handleStartWithOtp}>
                        <KeyRound className="h-4 w-4" /> Start Trip
                      </Button>
                    </div>
                  )}

                  {tripStatus === RideStatus.IN_PROGRESS && (
                    <Button
                      type="button"
                      variant="primary"
                      className="w-full"
                      onClick={handleCompleteTrip}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Complete Trip & Credit Ledger
                    </Button>
                  )}

                  {tripStatus === RideStatus.COMPLETED && (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setOtpInput('');
                        setTripStatus(RideStatus.MATCHING);
                      }}
                    >
                      Ready for Next Dispatch
                    </Button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3 text-xs text-[var(--yatri-muted)]">
                <span className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#EF4444]" /> Captain SOS Safety Escalation
                  (Simulated Alert)
                </span>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    pushToast({
                      title: 'Captain Safety Alert Logged',
                      description: 'Simulated YATRI Shield escalation dispatched to support desk.',
                      tone: 'info',
                    })
                  }
                >
                  Trigger Check
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <YatriMap
            center={{ lat: 12.96, lng: 77.62 }}
            zoom={12}
            markers={mapMarkers}
            heightClassName="h-72"
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Compass className="h-4 w-4 text-[#C4FA45]" /> Recommended Zones & EV Charging
              </CardTitle>
              <CardDescription>
                Synthetic SmartDemand zone guidance & EV infrastructure planning directory.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {RECOMMENDED_ZONES.map((z) => (
                <div
                  key={z.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3"
                >
                  <div>
                    <p className="font-medium">{z.name}</p>
                    <p className="text-xs text-[var(--yatri-muted)]">{z.demandIndex}</p>
                  </div>
                  <BatteryCharging className="h-4 w-4 text-[#22C55E]" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
