'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Wallet,
} from 'lucide-react';
import { formatInrFromPaise } from '@yatri/utils/currency';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
} from '@yatri/ui';
import { useAuthStore } from '@/store/auth-store';

const RECENT_LOCATIONS = [
  { label: 'Home — Indiranagar 12th Main', eta: '4 min EV nearby' },
  { label: 'Work — Bagmane Tech Park', eta: '6 min Mini nearby' },
  { label: 'KSR Bengaluru Railway Station', eta: 'Fixed FareLock ready' },
] as const;

const UPCOMING_RIDES = [
  {
    id: 'RD-2026-881',
    route: 'Indiranagar → MG Road Metro',
    when: 'Today, 18:30',
    category: 'YATRI EV',
    farePaise: 12900,
  },
  {
    id: 'RD-2026-890',
    route: 'Indiranagar → Kempegowda Airport',
    when: 'Tomorrow, 06:15',
    category: 'YATRI Prime',
    farePaise: 74900,
  },
] as const;

export default function PassengerDashboardPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="lime">Passenger Workspace</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Welcome{user ? `, ${user.fullName}` : ''}
          </h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Manage bookings, FareLock quotes, wallet balance, YATRI Plus credits, and safety
            settings.
          </p>
        </div>
        <Link href="/dashboard/book">
          <Button>
            Book New Ride <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Wallet Balance"
          value={formatInrFromPaise(50000)}
          delta="Active"
          deltaTone="success"
          hint="Instant UPI / Razorpay top-up"
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatCard
          label="Reward Points"
          value="250 pts"
          delta="Silver Tier"
          deltaTone="lime"
          hint="Redeemable on EV & Pool"
          icon={<Trophy className="h-5 w-5" />}
        />
        <StatCard
          label="YATRI Plus"
          value="18 Credits"
          delta="Monthly Pass"
          deltaTone="violet"
          hint="18% fare discount active"
          icon={<Sparkles className="h-5 w-5" />}
        />
        <StatCard
          label="Est. Carbon Saved"
          value="3.4 kg"
          delta="YATRI Green"
          deltaTone="success"
          hint="Modeled vs 148 gCO2/km cab"
          icon={<Leaf className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Upcoming &amp; Scheduled Rides</CardTitle>
            <CardDescription>Repeat saved corridors or manage FareLock bookings.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {UPCOMING_RIDES.map((ride) => (
              <div
                key={ride.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--yatri-border)] bg-[var(--yatri-surface-elevated)] p-3.5"
              >
                <div>
                  <p className="font-display text-sm font-semibold">{ride.route}</p>
                  <p className="text-xs text-[var(--yatri-muted)]">
                    {ride.id} &bull; {ride.when} &bull; {ride.category}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-display text-sm font-bold text-[#C4FA45]">
                    {formatInrFromPaise(ride.farePaise)}
                  </span>
                  <Link href={`/dashboard/rides/${ride.id}`}>
                    <Button size="sm" variant="outline">
                      Track
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Favourite &amp; Recent Locations</CardTitle>
            <CardDescription>One-tap quick pickup or destination prefill.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {RECENT_LOCATIONS.map((loc) => (
              <div
                key={loc.label}
                className="flex items-center justify-between rounded-xl border border-[var(--yatri-border)] p-3 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-[#7965F5]" />
                  <div>
                    <p className="font-semibold text-[var(--yatri-fg)]">{loc.label}</p>
                    <p className="text-[var(--yatri-muted)]">{loc.eta}</p>
                  </div>
                </div>
                <Link href="/dashboard/book">
                  <Button size="sm" variant="ghost">
                    Go
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card glass>
          <CardContent className="flex items-center justify-between p-4">
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold">YATRI Shield Ready</p>
              <p className="text-xs text-[var(--yatri-muted)]">
                NightGuard &amp; trip sharing active
              </p>
            </div>
            <Link href="/dashboard/safety">
              <Button size="sm" variant="outline">
                <ShieldCheck className="h-4 w-4" /> Safety
              </Button>
            </Link>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="flex items-center justify-between p-4">
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold">AI Mobility Assistant</p>
              <p className="text-xs text-[var(--yatri-muted)]">Compare fares or draft bookings</p>
            </div>
            <Link href="/dashboard/assistant">
              <Button size="sm" variant="secondary">
                Ask AI
              </Button>
            </Link>
          </CardContent>
        </Card>
        <Card glass>
          <CardContent className="flex items-center justify-between p-4">
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold">Support Tickets</p>
              <p className="text-xs text-[var(--yatri-muted)]">0 open disputes</p>
            </div>
            <Link href="/contact">
              <Button size="sm" variant="outline">
                <Ticket className="h-4 w-4" /> Help
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
