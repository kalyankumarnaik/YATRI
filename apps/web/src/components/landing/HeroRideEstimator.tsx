'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Lock, MapPin, Navigation, Sparkles } from 'lucide-react';
import { SERVICEABLE_CITIES, VEHICLE_CATEGORY_LIST } from '@yatri/config';
import { VehicleCategoryCode } from '@yatri/types';
import { formatInrFromPaise } from '@yatri/utils/currency';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Select,
  VehicleCategoryCard,
  YatriMap,
} from '@yatri/ui';

const PRESET_CORRIDORS = [
  {
    id: 'blr-mg-ind',
    cityCode: 'BLR',
    pickupLabel: 'MG Road Metro Station',
    pickup: { lat: 12.9756, lng: 77.6066 },
    dropLabel: 'Indiranagar 100ft Road',
    drop: { lat: 12.9784, lng: 77.6408 },
    distanceKm: 5.4,
    durationMin: 18,
  },
  {
    id: 'hyd-hitec-sec',
    cityCode: 'HYD',
    pickupLabel: 'HITEC City Mindspace',
    pickup: { lat: 17.4435, lng: 78.3772 },
    dropLabel: 'Secunderabad Railway Station',
    drop: { lat: 17.4344, lng: 78.5013 },
    distanceKm: 15.2,
    durationMin: 36,
  },
  {
    id: 'pun-shiv-hin',
    cityCode: 'PUN',
    pickupLabel: 'Shivajinagar Plaza',
    pickup: { lat: 18.5308, lng: 73.8475 },
    dropLabel: 'Hinjewadi Phase 2 Tech Park',
    drop: { lat: 18.5913, lng: 73.7389 },
    distanceKm: 16.8,
    durationMin: 39,
  },
] as const;

export function HeroRideEstimator() {
  const [corridorId, setCorridorId] = useState<string>(PRESET_CORRIDORS[0].id);
  const [pickupText, setPickupText] = useState<string>(PRESET_CORRIDORS[0].pickupLabel);
  const [dropText, setDropText] = useState<string>(PRESET_CORRIDORS[0].dropLabel);
  const [selectedCategory, setSelectedCategory] = useState<VehicleCategoryCode>(
    VehicleCategoryCode.EV,
  );

  const corridor = useMemo(
    () => PRESET_CORRIDORS.find((c) => c.id === corridorId) ?? PRESET_CORRIDORS[0],
    [corridorId],
  );

  const city = useMemo(
    () => SERVICEABLE_CITIES.find((c) => c.code === corridor.cityCode) ?? SERVICEABLE_CITIES[0]!,
    [corridor.cityCode],
  );

  const handleCorridorChange = (nextId: string) => {
    setCorridorId(nextId);
    const next = PRESET_CORRIDORS.find((c) => c.id === nextId);
    if (next) {
      setPickupText(next.pickupLabel);
      setDropText(next.dropLabel);
    }
  };

  const featuredCategories = VEHICLE_CATEGORY_LIST.slice(0, 6);

  const estimatePaise = (cat: (typeof featuredCategories)[number]) => {
    const raw =
      cat.baseFarePaise +
      Math.round(corridor.distanceKm * cat.perKmPaise) +
      Math.round(corridor.durationMin * cat.perMinutePaise);
    return Math.max(cat.minimumFarePaise, raw);
  };

  const selectedConfig =
    featuredCategories.find((c) => c.code === selectedCategory) ?? featuredCategories[0]!;
  const selectedFare = estimatePaise(selectedConfig);

  return (
    <section className="relative overflow-hidden border-b border-[var(--yatri-border)] py-12 sm:py-16">
      <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <Badge variant="lime">
            <Sparkles className="h-3.5 w-3.5" /> Smarter &bull; Safer &bull; Greener
          </Badge>

          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Urban mobility engineered for <span className="text-[#C4FA45]">clarity</span> and{' '}
            <span className="text-[#7965F5]">safety</span>.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[var(--yatri-muted)]">
            Your Journey, Our Priority. Lock transparent integer-verified fares with{' '}
            <strong className="text-[var(--yatri-fg)]">YATRI FareLock</strong>, match faster with{' '}
            <strong className="text-[var(--yatri-fg)]">SmartMatch</strong>, and ride with{' '}
            <strong className="text-[var(--yatri-fg)]">YATRI Shield</strong> &amp; EV-first options.
          </p>

          <Card glass>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold">
                  Instant Route &amp; Fare Estimator
                </span>
                <span className="text-xs text-[var(--yatri-muted)]">
                  {city.name} &bull; {corridor.distanceKm} km &bull; ~{corridor.durationMin} min
                </span>
              </div>

              <div className="space-y-1">
                <Label htmlFor="hero-corridor">Quick sample corridor</Label>
                <Select
                  id="hero-corridor"
                  value={corridorId}
                  onChange={(e) => handleCorridorChange(e.target.value)}
                >
                  {PRESET_CORRIDORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.cityCode}: {c.pickupLabel} &rarr; {c.dropLabel}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="hero-pickup">Pickup</Label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#C4FA45]" />
                    <Input
                      id="hero-pickup"
                      value={pickupText}
                      onChange={(e) => setPickupText(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="hero-drop">Destination</Label>
                  <div className="relative">
                    <Navigation className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7965F5]" />
                    <Input
                      id="hero-drop"
                      value={dropText}
                      onChange={(e) => setDropText(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C4FA45]/30 bg-[#C4FA45]/10 px-4 py-3">
                <div className="flex items-center gap-2 text-xs">
                  <Lock className="h-4 w-4 text-[#C4FA45]" />
                  <span>
                    FareLock estimate for <strong>{selectedConfig.name}</strong>:{' '}
                    <strong className="text-sm text-[#C4FA45]">
                      {formatInrFromPaise(selectedFare)}
                    </strong>
                  </span>
                </div>
                <Link
                  href={`/book?category=${selectedCategory}&pickup=${encodeURIComponent(pickupText)}&drop=${encodeURIComponent(dropText)}`}
                >
                  <Button size="sm">
                    Book Ride <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-6">
          <YatriMap
            center={corridor.pickup}
            zoom={12}
            heightClassName="h-72 sm:h-80"
            ariaLabel="Interactive OpenStreetMap route preview"
            routePoints={[corridor.pickup, corridor.drop]}
            markers={[
              {
                id: 'pickup',
                point: corridor.pickup,
                label: pickupText,
                kind: 'pickup',
              },
              {
                id: 'drop',
                point: corridor.drop,
                label: dropText,
                kind: 'destination',
              },
              {
                id: 'sim-drv-1',
                point: {
                  lat: corridor.pickup.lat + 0.004,
                  lng: corridor.pickup.lng + 0.005,
                },
                label: 'Nearby EV Captain',
                kind: 'driver',
                isSimulated: true,
              },
            ]}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            {featuredCategories.map((cat) => (
              <VehicleCategoryCard
                key={cat.code}
                category={cat}
                estimatedFarePaise={estimatePaise(cat)}
                selected={selectedCategory === cat.code}
                onSelect={() => setSelectedCategory(cat.code)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
