'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { io } from 'socket.io-client';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  Navigation,
  RefreshCw,
  Send,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { type DriverTelemetryEvent, RideStatus, VehicleCategoryCode } from '@yatri/types';
import { formatInrFromPaise } from '@yatri/utils/currency';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  YatriMap,
  useToast,
} from '@yatri/ui';
import { API_BASE_URL, apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';
import { type ClientRideRecord, useRidesStore } from '@/store/rides-store';

export default function RideLiveTrackingPage() {
  const params = useParams<{ id: string }>();
  const rideId = params?.id ?? '';
  const { pushToast } = useToast();
  const accessToken = useAuthStore((s) => s.accessToken);
  const storeRide = useRidesStore((s) => s.rides.find((r) => r.id === rideId));
  const upsertRide = useRidesStore((s) => s.upsertRide);
  const updateRideStatus = useRidesStore((s) => s.updateRideStatus);
  const appendMessage = useRidesStore((s) => s.appendMessage);

  const [telemetry, setTelemetry] = useState<DriverTelemetryEvent | null>(null);
  const [telemetryStale, setTelemetryStale] = useState(false);
  const [liveEtaMin, setLiveEtaMin] = useState<number | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [simStepIdx, setSimStepIdx] = useState(0);

  const [chatText, setChatText] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const cancelReason = 'Passenger cancelled via live tracking panel';
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');

  const ride: ClientRideRecord = useMemo(
    () =>
      storeRide ?? {
        id: rideId || 'ride-preview',
        category: VehicleCategoryCode.EV,
        status: RideStatus.DRIVER_ASSIGNED,
        tripTag: 'STANDARD',
        paymentMethod: 'WALLET' as ClientRideRecord['paymentMethod'],
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road Metro Station, Bengaluru' },
        destination: { lat: 12.9352, lng: 77.6245, address: 'Koramangala 4th Block, Bengaluru' },
        stops: [],
        isRoundTrip: false,
        rideOtp: '4821',
        estimatedDistanceKm: 5.4,
        estimatedDurationMin: 18,
        lockedFarePaise: 14800,
        cancellationFeePaise: 0,
        driverId: 'sim-drv-1',
        driverName: 'Vikram S. (Simulated Captain)',
        driverExplanation: 'Ranked #1 (score 0.91): 0.6 km away, ~3 min ETA, 94% acceptance.',
        isSimulated: true,
        createdAtIso: new Date().toISOString(),
        messages: [],
      },
    [storeRide, rideId],
  );

  // Sync initial ride snapshot from backend if authenticated
  useEffect(() => {
    if (!rideId || !accessToken) return;
    let cancelled = false;
    void apiRequest<{
      ride: {
        id: string;
        status: RideStatus;
        rideOtp: string;
        lockedFarePaise: number;
        finalFarePaise?: number | null;
        driverId?: string | null;
        pickup: { lat: number; lng: number; address?: string };
        destination: { lat: number; lng: number; address?: string };
      };
      telemetry: DriverTelemetryEvent | null;
      telemetryStale: boolean;
      etaMinutes: number | null;
      messages: Array<{ id: string; senderRole: string; content: string; createdAtIso: string }>;
    }>(`/realtime/rides/${rideId}/sync`)
      .then((snap) => {
        if (cancelled) return;
        setTelemetry(snap.telemetry);
        setTelemetryStale(snap.telemetryStale);
        setLiveEtaMin(snap.etaMinutes);
        upsertRide({
          ...ride,
          id: snap.ride.id,
          status: snap.ride.status,
          rideOtp: snap.ride.rideOtp,
          lockedFarePaise: snap.ride.lockedFarePaise,
          finalFarePaise: snap.ride.finalFarePaise ?? null,
          driverId: snap.ride.driverId ?? ride.driverId,
          messages: snap.messages,
        });
      })
      .catch(() => {
        // Fallback to local simulated state when backend is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [rideId, accessToken]);

  // Connect Socket.IO with reconnection recovery
  useEffect(() => {
    if (!rideId || !accessToken) return;
    const baseSocketUrl = API_BASE_URL.replace(/\/api\/v1$/, '');
    const socket = io(baseSocketUrl, {
      auth: { token: accessToken },
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('ride:join', { rideId });
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('driver:location', (evt: DriverTelemetryEvent) => {
      setTelemetry(evt);
      setTelemetryStale(false);
    });

    socket.on(
      'chat:message',
      (msg: { id: string; senderRole: string; content: string; createdAtIso: string }) => {
        appendMessage(rideId, msg);
      },
    );

    return () => {
      socket.disconnect();
    };
  }, [rideId, accessToken, appendMessage]);

  const handleSimulateGpsStep = async () => {
    try {
      const step = await apiRequest<{
        telemetry: DriverTelemetryEvent;
        etaMinutes: number | null;
        progressPct: number;
      }>(`/realtime/rides/${ride.id}/simulate-step`, { method: 'POST' });
      setTelemetry(step.telemetry);
      setTelemetryStale(false);
      if (step.etaMinutes) setLiveEtaMin(step.etaMinutes);
      pushToast({
        title: 'Simulated GPS Step',
        description: `Captain telemetry moved (${step.progressPct}% along route).`,
        tone: 'info',
      });
    } catch {
      const nextStep = Math.min(5, simStepIdx + 1);
      setSimStepIdx(nextStep);
      const t = nextStep / 5;
      const lat = Number(
        (ride.pickup.lat + (ride.destination.lat - ride.pickup.lat) * t).toFixed(6),
      );
      const lng = Number(
        (ride.pickup.lng + (ride.destination.lng - ride.pickup.lng) * t).toFixed(6),
      );
      setTelemetry({
        driverId: ride.driverId ?? 'sim-drv-1',
        rideId: ride.id,
        lat,
        lng,
        headingDeg: 95,
        speedKmh: 28,
        accuracyMeters: 8,
        isSimulated: true,
        recordedAtIso: new Date().toISOString(),
      });
      setLiveEtaMin(Math.max(1, Math.round(ride.estimatedDurationMin * (1 - t))));
    }
  };

  const handleSimulateLifecycleStep = async (next: RideStatus) => {
    try {
      if (next === RideStatus.DRIVER_ARRIVING) {
        await apiRequest(`/rides/${ride.id}/arriving`, { method: 'POST' });
      } else if (next === RideStatus.DRIVER_ARRIVED) {
        await apiRequest(`/rides/${ride.id}/arrived`, { method: 'POST' });
      } else if (next === RideStatus.IN_PROGRESS) {
        await apiRequest(`/rides/${ride.id}/verify-otp`, {
          method: 'POST',
          body: JSON.stringify({ otp: ride.rideOtp }),
        });
      } else if (next === RideStatus.COMPLETED) {
        await apiRequest(`/rides/${ride.id}/complete`, { method: 'POST' });
      }
    } catch {
      // Offline demo fallback still progresses ride cleanly
    }

    updateRideStatus(ride.id, next, {
      finalFarePaise: next === RideStatus.COMPLETED ? ride.lockedFarePaise : null,
    });
    pushToast({
      title: 'Trip State Updated',
      description: `Ride transitioned to ${next.replaceAll('_', ' ')}.`,
      tone: 'success',
    });
  };

  const handleCancelRide = async () => {
    const cat = VEHICLE_CATEGORIES[ride.category];
    let feePaise = 0;
    if (ride.status === RideStatus.DRIVER_ARRIVING)
      feePaise = Math.round(cat.cancellationFeePaise / 2);
    if (ride.status === RideStatus.DRIVER_ARRIVED) feePaise = cat.cancellationFeePaise;

    try {
      const cancelled = await apiRequest<{ cancellationFeePaise: number }>(
        `/rides/${ride.id}/cancel`,
        { method: 'POST', body: JSON.stringify({ reason: cancelReason }) },
      );
      feePaise = cancelled.cancellationFeePaise;
    } catch {
      // Offline preview cancellation fallback
    }

    updateRideStatus(ride.id, RideStatus.CANCELLED, { cancellationFeePaise: feePaise });
    setCancelOpen(false);
    pushToast({
      title: 'Ride Cancelled',
      description: `Cancellation fee applied: ${formatInrFromPaise(feePaise)}.`,
      tone: 'info',
    });
  };

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    const content = chatText.trim();
    if (!content) return;
    setChatText('');
    try {
      const sent = await apiRequest<{
        id: string;
        senderRole: string;
        content: string;
        createdAtIso: string;
      }>(`/messages/rides/${ride.id}`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      appendMessage(ride.id, sent);
    } catch {
      appendMessage(ride.id, {
        id: `local-msg-${Date.now()}`,
        senderRole: 'PASSENGER',
        content,
        createdAtIso: new Date().toISOString(),
      });
    }
  };

  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault();
    updateRideStatus(ride.id, ride.status, { rating, feedback });
    pushToast({
      title: 'Feedback Recorded',
      description: `Thank you for rating your ${VEHICLE_CATEGORIES[ride.category].name} trip ${rating}/5.`,
      tone: 'success',
    });
  };

  const markers = [
    {
      id: 'pickup',
      point: ride.pickup,
      label: `Pickup: ${ride.pickup.address}`,
      kind: 'pickup' as const,
    },
    {
      id: 'dest',
      point: ride.destination,
      label: `Drop: ${ride.destination.address}`,
      kind: 'destination' as const,
    },
    ...(telemetry
      ? [
          {
            id: 'captain',
            point: { lat: telemetry.lat, lng: telemetry.lng },
            label: `${ride.driverName ?? 'Captain'} (${telemetry.isSimulated ? 'Simulated GPS' : 'Live GPS'})`,
            kind: 'driver' as const,
            isSimulated: telemetry.isSimulated,
          },
        ]
      : []),
  ];

  const catConfig = VEHICLE_CATEGORIES[ride.category];
  const cancelEstimate =
    ride.status === RideStatus.DRIVER_ARRIVED
      ? catConfig.cancellationFeePaise
      : ride.status === RideStatus.DRIVER_ARRIVING
        ? Math.round(catConfig.cancellationFeePaise / 2)
        : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold">Live Trip Tracking</h1>
            <Badge variant="lime">{ride.status.replaceAll('_', ' ')}</Badge>
            {(telemetry?.isSimulated ?? ride.isSimulated) && (
              <Badge variant="warning">Simulated GPS Telemetry</Badge>
            )}
            {socketConnected && <Badge variant="success">Socket.IO Live</Badge>}
            {telemetryStale && <Badge variant="error">Stale GPS (&gt;15s)</Badge>}
          </div>
          <p className="mt-1 text-xs text-[var(--yatri-muted)]">
            {catConfig.name} &bull; {ride.id} &bull; ETA ~{liveEtaMin ?? ride.estimatedDurationMin}{' '}
            min
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/safety">
            <Button type="button" variant="danger" size="sm">
              <ShieldAlert className="h-4 w-4" /> YATRI Shield SOS
            </Button>
          </Link>
          {ride.status !== RideStatus.COMPLETED && ride.status !== RideStatus.CANCELLED && (
            <Button type="button" variant="outline" size="sm" onClick={() => setCancelOpen(true)}>
              Cancel Ride
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <YatriMap
            center={telemetry ? { lat: telemetry.lat, lng: telemetry.lng } : ride.pickup}
            zoom={13}
            markers={markers}
            routePoints={[ride.pickup, ...ride.stops, ride.destination]}
            heightClassName="h-80"
          />

          <Card>
            <CardHeader>
              <CardTitle>Trip Progression & Simulation Controls</CardTitle>
              <CardDescription>
                Verify passenger OTP initiation, simulate driver telemetry movement, and inspect
                SmartMatch auditability.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C4FA45]/30 bg-[#C4FA45]/10 p-3">
                <div className="flex items-center gap-3">
                  <KeyRound className="h-5 w-5 text-[#C4FA45]" />
                  <div>
                    <p className="text-xs text-[var(--yatri-muted)]">Start-Trip Verification OTP</p>
                    <p className="font-display text-xl font-bold tracking-widest text-[#C4FA45]">
                      {ride.rideOtp}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSimulateGpsStep()}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Step Simulated GPS
                </Button>
              </div>

              {ride.driverExplanation && (
                <div className="rounded-xl border border-[var(--yatri-border)] p-3 text-xs text-[var(--yatri-muted)]">
                  <span className="font-semibold text-[var(--yatri-text)]">
                    <Car className="mr-1 inline h-3.5 w-3.5 text-[#7965F5]" />
                    SmartMatch Assignment:
                  </span>{' '}
                  {ride.driverExplanation}
                </div>
              )}

              {ride.status !== RideStatus.COMPLETED && ride.status !== RideStatus.CANCELLED && (
                <div className="flex flex-wrap gap-2">
                  {ride.status === RideStatus.DRIVER_ASSIGNED && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSimulateLifecycleStep(RideStatus.DRIVER_ARRIVING)}
                    >
                      Simulate Captain Arriving
                    </Button>
                  )}
                  {(ride.status === RideStatus.DRIVER_ASSIGNED ||
                    ride.status === RideStatus.DRIVER_ARRIVING) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSimulateLifecycleStep(RideStatus.DRIVER_ARRIVED)}
                    >
                      Simulate Captain Arrived
                    </Button>
                  )}
                  {ride.status === RideStatus.DRIVER_ARRIVED && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => void handleSimulateLifecycleStep(RideStatus.IN_PROGRESS)}
                    >
                      <Navigation className="h-3.5 w-3.5" /> Verify OTP & Start Trip
                    </Button>
                  )}
                  {ride.status === RideStatus.IN_PROGRESS && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => void handleSimulateLifecycleStep(RideStatus.COMPLETED)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete Trip & Generate Invoice
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {(ride.status === RideStatus.COMPLETED || ride.status === RideStatus.CANCELLED) && (
            <Card>
              <CardHeader>
                <CardTitle>Digital Invoice & Trip Feedback</CardTitle>
                <CardDescription>
                  Invoice INV-{ride.id.slice(-8).toUpperCase()} &bull; Paid via {ride.paymentMethod}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--yatri-muted)]">Final Billed Total</span>
                  <span className="font-display text-lg font-bold text-[#C4FA45]">
                    {formatInrFromPaise(
                      ride.status === RideStatus.CANCELLED
                        ? ride.cancellationFeePaise
                        : (ride.finalFarePaise ?? ride.lockedFarePaise),
                    )}
                  </span>
                </div>

                <form
                  onSubmit={handleSubmitReview}
                  className="space-y-3 border-t border-[var(--yatri-border)] pt-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Rate Captain:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Rate ${star} stars`}
                        onClick={() => setRating(star)}
                        className="rounded p-1 hover:bg-white/10"
                      >
                        <Star
                          className={`h-4 w-4 ${star <= rating ? 'fill-[#C4FA45] text-[#C4FA45]' : 'text-[var(--yatri-muted)]'}`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Optional trip feedback"
                    />
                    <Button type="submit" variant="outline" size="sm">
                      Submit Review
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#7965F5]" /> In-App Ride Chat
              </CardTitle>
              <CardDescription>
                Privacy-preserving messaging scoped strictly to this ride room.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-[var(--yatri-border)] p-3">
                {ride.messages.length === 0 ? (
                  <p className="text-xs text-[var(--yatri-muted)]">
                    No messages yet. Send pickup directions to your captain below.
                  </p>
                ) : (
                  ride.messages.map((m) => (
                    <div key={m.id} className="rounded-lg bg-white/5 p-2 text-sm">
                      <p className="text-[11px] font-semibold text-[#C4FA45]">{m.senderRole}</p>
                      <p>{m.content}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={(e) => void handleSendChat(e)} className="flex gap-2">
                <Input
                  aria-label="Message captain"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="e.g. Waiting near Gate 2"
                />
                <Button type="submit" variant="primary" size="sm">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Route & Fare Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="text-[var(--yatri-muted)]">Pickup:</span> {ride.pickup.address}
              </p>
              <p>
                <span className="text-[var(--yatri-muted)]">Drop:</span> {ride.destination.address}
              </p>
              <p>
                <span className="text-[var(--yatri-muted)]">Locked Fare:</span>{' '}
                <strong className="text-[#C4FA45]">
                  {formatInrFromPaise(ride.lockedFarePaise)}
                </strong>
              </p>
              <p className="flex items-center gap-1.5 text-xs text-[var(--yatri-muted)]">
                <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B]" />
                Current cancellation fee: {formatInrFromPaise(cancelEstimate)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this ride?"
        description={`Estimated cancellation fee at status ${ride.status.replaceAll('_', ' ')}: ${formatInrFromPaise(cancelEstimate)}.`}
        confirmLabel="Confirm Cancellation"
        variant="danger"
        onConfirm={() => void handleCancelRide()}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
