'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Clock,
  LocateFixed,
  Lock,
  MapPin,
  Navigation,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { type FareLockQuote, PaymentMethod, RideStatus, VehicleCategoryCode } from '@yatri/types';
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
  Label,
  Select,
  VehicleCategoryCard,
  YatriMap,
  useToast,
} from '@yatri/ui';
import { apiRequest } from '@/lib/api-client';
import {
  buildPreviewBreakdown,
  type ClientGeoPoint,
  estimateClientDistanceKm,
  useRidesStore,
} from '@/store/rides-store';

const ROUTE_PRESETS: Array<{ label: string; point: ClientGeoPoint }> = [
  {
    label: 'MG Road Metro Station, Bengaluru',
    point: { lat: 12.9756, lng: 77.6066, address: 'MG Road Metro Station, Bengaluru' },
  },
  {
    label: 'Indiranagar 100ft Road, Bengaluru',
    point: { lat: 12.9784, lng: 77.6408, address: 'Indiranagar 100ft Road, Bengaluru' },
  },
  {
    label: 'Koramangala 4th Block, Bengaluru',
    point: { lat: 12.9352, lng: 77.6245, address: 'Koramangala 4th Block, Bengaluru' },
  },
  {
    label: 'Kempegowda International Airport, BLR',
    point: { lat: 13.1986, lng: 77.7066, address: 'Kempegowda International Airport, BLR' },
  },
  {
    label: 'KSR Bengaluru City Railway Station',
    point: { lat: 12.9781, lng: 77.5697, address: 'KSR Bengaluru City Railway Station' },
  },
];

const PAYMENT_OPTIONS: Array<{ value: PaymentMethod; label: string }> = [
  { value: PaymentMethod.WALLET, label: 'YATRI Wallet (Instant Ledger)' },
  { value: PaymentMethod.UPI, label: 'UPI (GPay / PhonePe / BHIM Sandbox)' },
  { value: PaymentMethod.RAZORPAY, label: 'Razorpay Sandbox (Cards / Netbanking)' },
  { value: PaymentMethod.CASH, label: 'Cash to Captain' },
];

export default function DashboardBookPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const upsertRide = useRidesStore((s) => s.upsertRide);

  const [pickup, setPickup] = useState<ClientGeoPoint>(ROUTE_PRESETS[0]!.point);
  const [destination, setDestination] = useState<ClientGeoPoint>(ROUTE_PRESETS[2]!.point);
  const [stops, setStops] = useState<ClientGeoPoint[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<VehicleCategoryCode>(
    VehicleCategoryCode.EV,
  );
  const [tripTag, setTripTag] = useState<
    'STANDARD' | 'AIRPORT' | 'RAILWAY' | 'CAMPUS' | 'NIGHTGUARD'
  >('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.WALLET);
  const [isRoundTrip, setIsRoundTrip] = useState(false);
  const [scheduledForLocal, setScheduledForLocal] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [bookingForGuest, setBookingForGuest] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');

  const [fareLock, setFareLock] = useState<FareLockQuote | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [locking, setLocking] = useState(false);
  const [booking, setBooking] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const totalDistanceKm = useMemo(() => {
    const waypoints = [pickup, ...stops, destination];
    let sum = 0;
    for (let i = 1; i < waypoints.length; i += 1) {
      sum += estimateClientDistanceKm(waypoints[i - 1]!, waypoints[i]!);
    }
    return Number(sum.toFixed(2));
  }, [pickup, stops, destination]);

  const estimatedDurationMin = useMemo(
    () => Math.max(5, Math.round(totalDistanceKm * 3.1 + stops.length * 4)),
    [totalDistanceKm, stops.length],
  );

  const categoryFares = useMemo(() => {
    const map = {} as Record<VehicleCategoryCode, ReturnType<typeof buildPreviewBreakdown>>;
    for (const cat of Object.values(VehicleCategoryCode)) {
      map[cat] = buildPreviewBreakdown(
        cat,
        totalDistanceKm,
        estimatedDurationMin,
        isRoundTrip,
        promoCode,
      );
    }
    return map;
  }, [totalDistanceKm, estimatedDurationMin, isRoundTrip, promoCode]);

  const activeBreakdown =
    fareLock && fareLock.category === selectedCategory && remainingSeconds > 0
      ? fareLock.breakdown
      : categoryFares[selectedCategory];

  useEffect(() => {
    if (!fareLock) return;
    const tick = () => {
      const diffSec = Math.max(
        0,
        Math.floor((Date.parse(fareLock.expiresAtIso) - Date.now()) / 1000),
      );
      setRemainingSeconds(diffSec);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [fareLock]);

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('Browser geolocation unavailable; using Bengaluru MG Road.');
      return;
    }
    setGeoStatus('Requesting location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setPickup({ lat, lng, address: `Current Location (${lat}, ${lng})` });
        setFareLock(null);
        setGeoStatus(`GPS coordinates locked (${lat}, ${lng})`);
      },
      () => {
        setGeoStatus('Location permission denied — manual pickup enabled.');
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  };

  const handleAddStop = () => {
    if (stops.length >= 3) {
      pushToast({
        title: 'Maximum stops reached',
        description: 'Up to 3 intermediate stops allowed.',
        tone: 'error',
      });
      return;
    }
    setStops((prev) => [...prev, ROUTE_PRESETS[1]!.point]);
    setFareLock(null);
  };

  const handleLockFare = async () => {
    setLocking(true);
    try {
      const quote = await apiRequest<FareLockQuote>('/pricing/fare-lock', {
        method: 'POST',
        body: JSON.stringify({
          pickup,
          destination,
          stops,
          category: selectedCategory,
          promoCode: promoCode || undefined,
          lockSeconds: 300,
          isRoundTrip,
        }),
      });
      setFareLock(quote);
      pushToast({
        title: 'YATRI FareLock Active',
        description: `Fare locked at ${formatInrFromPaise(quote.breakdown.totalPaise)} for 5 minutes.`,
        tone: 'success',
      });
    } catch {
      const now = Date.now();
      const simBreakdown = categoryFares[selectedCategory];
      const simQuote: FareLockQuote = {
        quoteId: `flq-preview-${now}`,
        passengerId: 'preview-passenger',
        category: selectedCategory,
        pickup,
        destination,
        estimatedDistanceKm: totalDistanceKm,
        estimatedDurationMin,
        breakdown: simBreakdown,
        lockedAtIso: new Date(now).toISOString(),
        expiresAtIso: new Date(now + 300_000).toISOString(),
        ttlSeconds: 300,
        signature: 'preview-signature',
        adjustmentNotice:
          'Simulated preview quote: route additions or extended pickup wait time recalculate total.',
      };
      setFareLock(simQuote);
      pushToast({
        title: 'FareLock Preview Active',
        description: `Quote held locally at ${formatInrFromPaise(simBreakdown.totalPaise)} for 5:00.`,
        tone: 'success',
      });
    } finally {
      setLocking(false);
    }
  };

  const handleConfirmBooking = async () => {
    setBooking(true);
    const idempotencyKey = `web-book-${Date.now()}`;
    try {
      const created = await apiRequest<{
        id: string;
        rideOtp: string;
        status: RideStatus;
        lockedFarePaise: number;
      }>('/rides', {
        method: 'POST',
        body: JSON.stringify({
          pickup,
          destination,
          stops,
          category: selectedCategory,
          paymentMethod,
          fareLockQuoteId:
            fareLock && !fareLock.quoteId.startsWith('flq-preview-') && remainingSeconds > 0
              ? fareLock.quoteId
              : undefined,
          scheduledForIso: scheduledForLocal
            ? new Date(scheduledForLocal).toISOString()
            : undefined,
          isRoundTrip,
          tripTag,
          passengerSeats: 1,
          guestRider:
            bookingForGuest && guestName && guestPhone
              ? { name: guestName, phone: guestPhone }
              : undefined,
          promoCode: promoCode || undefined,
          idempotencyKey,
        }),
      });

      let assignedDriverId: string | null = null;
      let driverExplanation: string | null = null;
      let rideStatus = created.status;

      if (!scheduledForLocal) {
        const dispatch = await apiRequest<{
          rideStatus: RideStatus;
          assignedDriverId: string | null;
          activeOffer: { driverId: string; explanation: string } | null;
        }>('/matching/dispatch', {
          method: 'POST',
          body: JSON.stringify({
            rideId: created.id,
            autoAssign: true,
            preferEv: selectedCategory === VehicleCategoryCode.EV,
          }),
        });
        assignedDriverId = dispatch.assignedDriverId;
        driverExplanation = dispatch.activeOffer?.explanation ?? null;
        rideStatus = dispatch.rideStatus;
      }

      upsertRide({
        id: created.id,
        category: selectedCategory,
        status: rideStatus,
        tripTag,
        paymentMethod,
        pickup,
        destination,
        stops,
        isRoundTrip,
        scheduledForIso: scheduledForLocal ? new Date(scheduledForLocal).toISOString() : null,
        guestRider: bookingForGuest && guestName ? { name: guestName, phone: guestPhone } : null,
        rideOtp: created.rideOtp,
        estimatedDistanceKm: totalDistanceKm,
        estimatedDurationMin,
        lockedFarePaise: created.lockedFarePaise,
        cancellationFeePaise: 0,
        driverId: assignedDriverId,
        driverName: assignedDriverId ? `Captain ${assignedDriverId}` : null,
        driverExplanation,
        isSimulated: true,
        createdAtIso: new Date().toISOString(),
        messages: [],
      });

      pushToast({
        title: 'Ride Booked',
        description: `OTP ${created.rideOtp} ready. Opening live tracking...`,
        tone: 'success',
      });
      router.push(`/dashboard/rides/${created.id}`);
    } catch {
      const localId = `ride-sim-${Date.now()}`;
      const otp = String(Math.floor(1000 + Math.random() * 9000));
      upsertRide({
        id: localId,
        category: selectedCategory,
        status: scheduledForLocal ? RideStatus.REQUESTED : RideStatus.DRIVER_ASSIGNED,
        tripTag,
        paymentMethod,
        pickup,
        destination,
        stops,
        isRoundTrip,
        scheduledForIso: scheduledForLocal ? new Date(scheduledForLocal).toISOString() : null,
        guestRider: bookingForGuest && guestName ? { name: guestName, phone: guestPhone } : null,
        rideOtp: otp,
        estimatedDistanceKm: totalDistanceKm,
        estimatedDurationMin,
        lockedFarePaise: activeBreakdown.totalPaise,
        cancellationFeePaise: 0,
        driverId: scheduledForLocal ? null : 'sim-drv-1',
        driverName: scheduledForLocal ? null : 'Vikram S. (Simulated Captain)',
        driverExplanation: scheduledForLocal
          ? 'Scheduled ride queued.'
          : 'Simulated SmartMatch #1 (score 0.91): 0.6 km away, ~3 min ETA, 94% acceptance.',
        isSimulated: true,
        createdAtIso: new Date().toISOString(),
        messages: [],
      });
      pushToast({
        title: 'Simulated Ride Dispatched',
        description: `Offline preview ride ${localId} created with OTP ${otp}.`,
        tone: 'success',
      });
      router.push(`/dashboard/rides/${localId}`);
    } finally {
      setBooking(false);
    }
  };

  const mapMarkers = [
    { id: 'pickup', point: pickup, label: `Pickup: ${pickup.address}`, kind: 'pickup' as const },
    ...stops.map((s, idx) => ({
      id: `stop-${idx}`,
      point: s,
      label: `Stop ${idx + 1}: ${s.address}`,
      kind: 'stop' as const,
    })),
    {
      id: 'dest',
      point: destination,
      label: `Drop: ${destination.address}`,
      kind: 'destination' as const,
    },
  ];

  const countdownLabel = `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Book a YATRI Ride</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Configure pickup, multi-stop waypoints, FareLock quote hold, and SmartMatch dispatch.
          </p>
        </div>
        <Badge variant="violet">
          <Sparkles className="h-3.5 w-3.5" /> FareLock + SmartMatch Ready
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Route & Trip Options</CardTitle>
              <CardDescription>
                Choose preset landmarks or detect GPS location with explicit browser permission.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="pickup-select">Pickup Location</Label>
                <Button type="button" variant="outline" size="sm" onClick={handleUseMyLocation}>
                  <LocateFixed className="h-4 w-4" /> Detect My Location
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Select
                  id="pickup-select"
                  value={pickup.address}
                  onChange={(e) => {
                    const match = ROUTE_PRESETS.find((p) => p.label === e.target.value);
                    if (match) {
                      setPickup(match.point);
                      setFareLock(null);
                    }
                  }}
                >
                  {ROUTE_PRESETS.map((p) => (
                    <option key={p.label} value={p.label}>
                      {p.label}
                    </option>
                  ))}
                  {!ROUTE_PRESETS.some((p) => p.label === pickup.address) && (
                    <option value={pickup.address}>{pickup.address}</option>
                  )}
                </Select>
                <Input
                  aria-label="Custom pickup address"
                  value={pickup.address}
                  onChange={(e) => setPickup((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder="Edit pickup landmark"
                />
              </div>
              {geoStatus && <p className="text-xs text-[var(--yatri-muted)]">{geoStatus}</p>}

              {stops.map((stop, idx) => (
                <div key={`stop-${idx}`} className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[#7965F5]" />
                  <Select
                    aria-label={`Stop ${idx + 1}`}
                    value={stop.address}
                    onChange={(e) => {
                      const match = ROUTE_PRESETS.find((p) => p.label === e.target.value);
                      if (match) {
                        setStops((prev) => prev.map((item, i) => (i === idx ? match.point : item)));
                        setFareLock(null);
                      }
                    }}
                  >
                    {ROUTE_PRESETS.map((p) => (
                      <option key={p.label} value={p.label}>
                        Stop {idx + 1}: {p.label}
                      </option>
                    ))}
                  </Select>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove stop ${idx + 1}`}
                    onClick={() => {
                      setStops((prev) => prev.filter((_, i) => i !== idx));
                      setFareLock(null);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <div className="space-y-2">
                <Label htmlFor="dest-select">Destination</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Select
                    id="dest-select"
                    value={destination.address}
                    onChange={(e) => {
                      const match = ROUTE_PRESETS.find((p) => p.label === e.target.value);
                      if (match) {
                        setDestination(match.point);
                        setFareLock(null);
                      }
                    }}
                  >
                    {ROUTE_PRESETS.map((p) => (
                      <option key={p.label} value={p.label}>
                        {p.label}
                      </option>
                    ))}
                  </Select>
                  <Input
                    aria-label="Custom destination address"
                    value={destination.address}
                    onChange={(e) =>
                      setDestination((prev) => ({ ...prev, address: e.target.value }))
                    }
                    placeholder="Edit drop landmark"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button type="button" variant="outline" size="sm" onClick={handleAddStop}>
                  <Plus className="h-4 w-4" /> Add Stop ({stops.length}/3)
                </Button>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={isRoundTrip}
                    onChange={(e) => {
                      setIsRoundTrip(e.target.checked);
                      setFareLock(null);
                    }}
                  />
                  Round trip
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={bookingForGuest}
                    onChange={(e) => setBookingForGuest(e.target.checked)}
                  />
                  Book for friend / family
                </label>
              </div>

              {bookingForGuest && (
                <div className="grid gap-3 rounded-xl border border-[var(--yatri-border)] p-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="guest-name">Guest Name</Label>
                    <Input
                      id="guest-name"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Riya Sharma"
                    />
                  </div>
                  <div>
                    <Label htmlFor="guest-phone">Guest Phone</Label>
                    <Input
                      id="guest-phone"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="+919876543219"
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label htmlFor="trip-tag">Trip Type</Label>
                  <Select
                    id="trip-tag"
                    value={tripTag}
                    onChange={(e) => setTripTag(e.target.value as typeof tripTag)}
                  >
                    <option value="STANDARD">Standard City Ride</option>
                    <option value="AIRPORT">Airport Transfer</option>
                    <option value="RAILWAY">Railway Station Pickup/Drop</option>
                    <option value="CAMPUS">YATRI Campus Commute</option>
                    <option value="NIGHTGUARD">YATRI NightGuard Enabled</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="schedule-dt">Schedule (Optional)</Label>
                  <Input
                    id="schedule-dt"
                    type="datetime-local"
                    value={scheduledForLocal}
                    onChange={(e) => setScheduledForLocal(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="promo-code">Promo Code</Label>
                  <Input
                    id="promo-code"
                    value={promoCode}
                    onChange={(e) => {
                      setPromoCode(e.target.value);
                      setFareLock(null);
                    }}
                    placeholder="Try YATRIGREEN"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Choose Vehicle Category (9 Services)</CardTitle>
              <CardDescription>
                Route estimate: ~{totalDistanceKm} km &bull; ~{estimatedDurationMin} min
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {Object.values(VEHICLE_CATEGORIES).map((cat) => (
                <VehicleCategoryCard
                  key={cat.code}
                  category={cat}
                  estimatedFarePaise={categoryFares[cat.code].totalPaise}
                  selected={selectedCategory === cat.code}
                  onSelect={() => {
                    setSelectedCategory(cat.code);
                    setFareLock(null);
                  }}
                />
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <YatriMap
            center={pickup}
            zoom={12}
            markers={mapMarkers}
            routePoints={[pickup, ...stops, destination]}
            heightClassName="h-72"
          />

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Fare Breakdown & FareLock</CardTitle>
                {fareLock && remainingSeconds > 0 ? (
                  <Badge variant="lime">
                    <Lock className="h-3 w-3" /> Locked {countdownLabel}
                  </Badge>
                ) : (
                  <Badge variant="default">Estimate</Badge>
                )}
              </div>
              <CardDescription>
                Exact integer paise arithmetic with transparent taxes and cancellation policy.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--yatri-muted)]">Base Fare</span>
                  <span>{formatInrFromPaise(activeBreakdown.baseFarePaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--yatri-muted)]">Distance ({totalDistanceKm} km)</span>
                  <span>{formatInrFromPaise(activeBreakdown.distanceFarePaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--yatri-muted)]">
                    Estimated Time ({estimatedDurationMin} min)
                  </span>
                  <span>{formatInrFromPaise(activeBreakdown.durationFarePaise)}</span>
                </div>
                {activeBreakdown.discountPaise > 0 && (
                  <div className="flex justify-between text-[#22C55E]">
                    <span>Promo Discount</span>
                    <span>-{formatInrFromPaise(activeBreakdown.discountPaise)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[var(--yatri-muted)]">Platform Fee + GST</span>
                  <span>
                    {formatInrFromPaise(
                      activeBreakdown.platformFeePaise + activeBreakdown.taxPaise,
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--yatri-border)] pt-2 font-display text-lg font-bold">
                  <span>Total Payable</span>
                  <span className="text-[#C4FA45]">
                    {formatInrFromPaise(activeBreakdown.totalPaise)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-white/5 p-3 text-xs text-[var(--yatri-muted)]">
                <p>
                  <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-[#22C55E]" />
                  Free cancellation until captain departs; 50% (
                  {formatInrFromPaise(Math.round(activeBreakdown.cancellationFeeEstimatePaise / 2))}
                  ) while arriving; 100% (
                  {formatInrFromPaise(activeBreakdown.cancellationFeeEstimatePaise)}) after arrival.
                  Route additions or excess wait time recalculate the locked quote.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="payment-method">Payment Method</Label>
                <Select
                  id="payment-method"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                >
                  {PAYMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleLockFare}
                  disabled={locking}
                >
                  <Clock className="h-4 w-4" />
                  {locking ? 'Locking...' : 'Lock Fare (5 min)'}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  className="flex-1"
                  onClick={handleConfirmBooking}
                  disabled={booking}
                >
                  <Navigation className="h-4 w-4" />
                  {booking ? 'Booking...' : 'Confirm & Dispatch'}
                </Button>
              </div>

              {bookingForGuest && (
                <p className="flex items-center gap-1.5 text-xs text-[#7965F5]">
                  <UserPlus className="h-3.5 w-3.5" /> OTP will be shared for your guest rider.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
