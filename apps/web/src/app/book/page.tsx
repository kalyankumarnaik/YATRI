'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Lock, MapPin, Navigation } from 'lucide-react';
import { VEHICLE_CATEGORY_LIST } from '@yatri/config';
import { VehicleCategoryCode } from '@yatri/types';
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
  VehicleCategoryCard,
  YatriMap,
} from '@yatri/ui';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default function PublicBookPage() {
  const [pickup, setPickup] = useState('MG Road Metro Station, Bengaluru');
  const [destination, setDestination] = useState('Koramangala 4th Block, Bengaluru');
  const [distanceKm, setDistanceKm] = useState(7.5);
  const [category, setCategory] = useState<VehicleCategoryCode>(VehicleCategoryCode.EV);

  const estDurationMin = Math.max(8, Math.round(distanceKm * 2.6));

  const computeBreakdown = (code: VehicleCategoryCode) => {
    const cfg = VEHICLE_CATEGORY_LIST.find((c) => c.code === code) ?? VEHICLE_CATEGORY_LIST[0]!;
    const distFare = Math.round(distanceKm * cfg.perKmPaise);
    const timeFare = Math.round(estDurationMin * cfg.perMinutePaise);
    const subtotal = Math.max(cfg.minimumFarePaise, cfg.baseFarePaise + distFare + timeFare);
    const tax = Math.round(subtotal * 0.05);
    return {
      cfg,
      distFare,
      timeFare,
      tax,
      total: subtotal + tax,
    };
  };

  const selected = computeBreakdown(category);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-12 sm:px-6"
      >
        <div className="space-y-2">
          <Badge variant="lime">YATRI FareLock Preview</Badge>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Book a Ride
          </h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Preview transparent integer-paise fare breakdowns and lock your quote inside the
            Passenger Dashboard.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Trip Details</CardTitle>
                <CardDescription>
                  Enter pickup, drop-off, and estimated trip distance.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <Label htmlFor="book-pickup">Pickup Location</Label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#C4FA45]" />
                    <Input
                      id="book-pickup"
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="book-drop">Destination</Label>
                  <div className="relative">
                    <Navigation className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7965F5]" />
                    <Input
                      id="book-drop"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="book-distance">Route Distance (km): {distanceKm} km</Label>
                  <input
                    id="book-distance"
                    type="range"
                    min={1}
                    max={40}
                    step={0.5}
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(Number(e.target.value))}
                    className="w-full accent-[#C4FA45]"
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--yatri-muted)]">Base Fare</span>
                    <span>{formatInrFromPaise(selected.cfg.baseFarePaise)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--yatri-muted)]">Distance ({distanceKm} km)</span>
                    <span>{formatInrFromPaise(selected.distFare)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--yatri-muted)]">
                      Duration (~{estDurationMin} min)
                    </span>
                    <span>{formatInrFromPaise(selected.timeFare)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--yatri-muted)]">Estimated GST (5%)</span>
                    <span>{formatInrFromPaise(selected.tax)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--yatri-border)] pt-2 text-sm font-bold">
                    <span>Estimated Total</span>
                    <span className="text-[#C4FA45]">{formatInrFromPaise(selected.total)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link href="/dashboard/book" className="flex-1">
                    <Button className="w-full">
                      <Lock className="h-4 w-4" /> Continue to FareLock Booking
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button variant="outline">Login</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <YatriMap
              center={{ lat: 12.956, lng: 77.612 }}
              zoom={13}
              heightClassName="h-72"
              routePoints={[
                { lat: 12.9756, lng: 77.6066 },
                { lat: 12.9352, lng: 77.6245 },
              ]}
              markers={[
                { id: 'p', point: { lat: 12.9756, lng: 77.6066 }, label: pickup, kind: 'pickup' },
                {
                  id: 'd',
                  point: { lat: 12.9352, lng: 77.6245 },
                  label: destination,
                  kind: 'destination',
                },
              ]}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {VEHICLE_CATEGORY_LIST.map((cat) => (
                <VehicleCategoryCard
                  key={cat.code}
                  category={cat}
                  estimatedFarePaise={computeBreakdown(cat.code).total}
                  selected={category === cat.code}
                  onSelect={() => setCategory(cat.code)}
                />
              ))}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
