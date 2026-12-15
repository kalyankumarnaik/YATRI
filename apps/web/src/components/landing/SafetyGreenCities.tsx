import Link from 'next/link';
import { Leaf, MapPinned, MoonStar, ShieldAlert } from 'lucide-react';
import { CARBON_METHODOLOGY_DISCLOSURE, SERVICEABLE_CITIES } from '@yatri/config';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@yatri/ui';

export function SafetyGreenCities() {
  return (
    <section className="border-b border-[var(--yatri-border)] py-14 sm:py-16">
      <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <Badge variant="error" className="w-fit">
                <ShieldAlert className="h-3.5 w-3.5" /> YATRI Shield &amp; NightGuard
              </Badge>
              <CardTitle className="pt-2 text-2xl">Active Protection on Every Trip</CardTitle>
              <CardDescription>
                OTP ride start verification, revocable live trip-sharing links, route deviation
                detection, and late-night NightGuard check-ins with well-lit pickup hubs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-[var(--yatri-muted)]">
              <div className="flex items-start gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3 text-[var(--yatri-fg)]">
                <MoonStar className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <span>
                  Disclosure: Local &amp; demo SOS alerts operate as clearly labeled simulated
                  safety dispatches and do not connect to public emergency services without explicit
                  regional integration.
                </span>
              </div>
              <Link href="/safety" className="inline-block">
                <Button variant="outline" size="sm">
                  Explore YATRI Safety
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Badge variant="success" className="w-fit">
                <Leaf className="h-3.5 w-3.5" /> YATRI Green
              </Badge>
              <CardTitle className="pt-2 text-2xl">Greener Urban Commutes</CardTitle>
              <CardDescription>
                Prioritize zero-tailpipe-emission EVs, split commutes with YATRI Pool, and track
                your monthly estimated carbon savings and green reward milestones.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-[var(--yatri-muted)]">
              <div className="rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-3 text-[var(--yatri-fg)]">
                {CARBON_METHODOLOGY_DISCLOSURE.baselineDescription}{' '}
                {CARBON_METHODOLOGY_DISCLOSURE.measurementNotice}
              </div>
              <Link href="/services" className="inline-block">
                <Button variant="outline" size="sm">
                  Compare Vehicle Emissions
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight">Serviceable Cities</h2>
              <p className="mt-1 text-sm text-[var(--yatri-muted)]">
                Configured service zones and NightGuard well-lit pickup bays across major hubs.
              </p>
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICEABLE_CITIES.map((city) => (
              <Card key={city.code}>
                <CardContent className="flex items-start justify-between gap-3 p-5">
                  <div>
                    <h3 className="font-display text-base font-semibold">{city.name}</h3>
                    <p className="text-xs text-[var(--yatri-muted)]">
                      {city.state} &bull; {city.radiusKm} km service radius
                    </p>
                    <p className="mt-2 text-xs text-[#C4FA45]">
                      {city.nightGuardSafeHubs.length} NightGuard safe hub(s)
                    </p>
                  </div>
                  <MapPinned className="h-5 w-5 text-[#7965F5]" aria-hidden="true" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
