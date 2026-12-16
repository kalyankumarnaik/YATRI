'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Calendar, FileText, MapPin, RefreshCw, Search } from 'lucide-react';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { RideStatus, isActiveRideStatus } from '@yatri/types';
import { formatInrFromPaise } from '@yatri/utils/currency';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Tabs,
  useToast,
} from '@yatri/ui';
import { apiRequest } from '@/lib/api-client';
import { type ClientRideRecord, useRidesStore } from '@/store/rides-store';

function statusBadgeVariant(
  status: RideStatus,
): 'lime' | 'violet' | 'success' | 'warning' | 'error' | 'default' {
  switch (status) {
    case RideStatus.COMPLETED:
      return 'success';
    case RideStatus.CANCELLED:
    case RideStatus.EXPIRED:
    case RideStatus.NO_DRIVER_AVAILABLE:
      return 'error';
    case RideStatus.IN_PROGRESS:
    case RideStatus.DRIVER_ARRIVED:
      return 'lime';
    case RideStatus.DRIVER_ASSIGNED:
    case RideStatus.DRIVER_ARRIVING:
      return 'violet';
    default:
      return 'warning';
  }
}

export default function DashboardRidesPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const rides = useRidesStore((s) => s.rides);
  const upsertRide = useRidesStore((s) => s.upsertRide);
  const [filterTab, setFilterTab] = useState<'ALL' | 'ACTIVE' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [query, setQuery] = useState('');
  const [repeatingId, setRepeatingId] = useState<string | null>(null);

  const filteredRides = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rides.filter((r) => {
      if (filterTab === 'ACTIVE' && !isActiveRideStatus(r.status)) return false;
      if (filterTab === 'UPCOMING' && !r.scheduledForIso) return false;
      if (filterTab === 'COMPLETED' && r.status !== RideStatus.COMPLETED) return false;
      if (!q) return true;
      return (
        r.pickup.address.toLowerCase().includes(q) ||
        r.destination.address.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
      );
    });
  }, [rides, filterTab, query]);

  const handleRepeatRide = async (ride: ClientRideRecord) => {
    setRepeatingId(ride.id);
    try {
      const repeated = await apiRequest<{
        id: string;
        rideOtp: string;
        lockedFarePaise: number;
        status: RideStatus;
      }>(`/rides/${ride.id}/repeat`, { method: 'POST' });
      upsertRide({
        ...ride,
        id: repeated.id,
        status: repeated.status,
        rideOtp: repeated.rideOtp,
        lockedFarePaise: repeated.lockedFarePaise,
        finalFarePaise: null,
        driverId: null,
        driverName: null,
        createdAtIso: new Date().toISOString(),
        messages: [],
      });
      pushToast({
        title: 'Ride Repeated',
        description: `Created ride ${repeated.id} with OTP ${repeated.rideOtp}.`,
        tone: 'success',
      });
      router.push(`/dashboard/rides/${repeated.id}`);
    } catch {
      const localId = `ride-sim-${Date.now()}`;
      const otp = String(Math.floor(1000 + Math.random() * 9000));
      upsertRide({
        ...ride,
        id: localId,
        status: RideStatus.DRIVER_ASSIGNED,
        rideOtp: otp,
        finalFarePaise: null,
        driverId: 'sim-drv-1',
        driverName: 'Vikram S. (Simulated Captain)',
        createdAtIso: new Date().toISOString(),
        isSimulated: true,
        messages: [],
      });
      pushToast({
        title: 'Repeated as Simulated Ride',
        description: `Preview ride ${localId} ready.`,
        tone: 'success',
      });
      router.push(`/dashboard/rides/${localId}`);
    } finally {
      setRepeatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">My Rides & History</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Track live trips, inspect itemized invoices, or repeat frequent commutes in one click.
          </p>
        </div>
        <Link href="/dashboard/book">
          <Button variant="primary">Book New Ride</Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          value={filterTab}
          onChange={setFilterTab}
          tabs={[
            { value: 'ALL', label: 'All', badge: rides.length },
            {
              value: 'ACTIVE',
              label: 'Active',
              badge: rides.filter((r) => isActiveRideStatus(r.status)).length,
            },
            {
              value: 'UPCOMING',
              label: 'Upcoming',
              badge: rides.filter((r) => Boolean(r.scheduledForIso)).length,
            },
            {
              value: 'COMPLETED',
              label: 'Completed',
              badge: rides.filter((r) => r.status === RideStatus.COMPLETED).length,
            },
          ]}
        />
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--yatri-muted)]" />
          <Input
            aria-label="Filter rides"
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pickup, drop, or ride ID"
          />
        </div>
      </div>

      {filteredRides.length === 0 ? (
        <EmptyState
          title="No matching rides found"
          description="Book a new ride or switch tabs to see other journeys."
          action={
            <Link href="/dashboard/book">
              <Button variant="primary">Book a Ride</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {filteredRides.map((ride) => {
            const cat = VEHICLE_CATEGORIES[ride.category];
            return (
              <Card key={ride.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-base">{cat.name}</CardTitle>
                        <Badge variant={statusBadgeVariant(ride.status)}>
                          {ride.status.replaceAll('_', ' ')}
                        </Badge>
                        {ride.isSimulated && <Badge variant="default">Simulated</Badge>}
                      </div>
                      <CardDescription className="mt-1 flex items-center gap-2 text-xs">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(ride.createdAtIso).toLocaleString()} &bull; {ride.id}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg font-bold text-[#C4FA45]">
                        {formatInrFromPaise(ride.finalFarePaise ?? ride.lockedFarePaise)}
                      </p>
                      <p className="text-xs text-[var(--yatri-muted)]">{ride.paymentMethod}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
                      <div>
                        <p className="text-xs text-[var(--yatri-muted)]">Pickup</p>
                        <p className="font-medium">{ride.pickup.address}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#7965F5]" />
                      <div>
                        <p className="text-xs text-[var(--yatri-muted)]">Destination</p>
                        <p className="font-medium">{ride.destination.address}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--yatri-border)] pt-3">
                    <div className="text-xs text-[var(--yatri-muted)]">
                      ~{ride.estimatedDistanceKm} km &bull; ~{ride.estimatedDurationMin} min
                      {ride.driverName ? ` • ${ride.driverName}` : ''}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={repeatingId === ride.id}
                        onClick={() => void handleRepeatRide(ride)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Repeat
                      </Button>
                      <Link href={`/dashboard/rides/${ride.id}`}>
                        <Button type="button" variant="primary" size="sm">
                          {ride.status === RideStatus.COMPLETED ? (
                            <>
                              <FileText className="h-3.5 w-3.5" /> Receipt & Details
                            </>
                          ) : (
                            <>
                              Live Track <ArrowRight className="h-3.5 w-3.5" />
                            </>
                          )}
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
