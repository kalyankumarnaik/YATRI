import Link from 'next/link';
import {
  AlertTriangle,
  KeyRound,
  MapPin,
  MoonStar,
  Route,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { SERVICEABLE_CITIES } from '@yatri/config';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@yatri/ui';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

const SHIELD_PILLARS = [
  {
    title: '4-Digit Ride OTP Verification',
    detail:
      'Trips cannot transition to IN_PROGRESS until the assigned captain verifies your trip OTP.',
    icon: KeyRound,
  },
  {
    title: 'Expiring & Revocable Trip Sharing',
    detail:
      'Generate privacy-preserving live share tokens with automatic trip-end expiry and instant manual revocation.',
    icon: Share2,
  },
  {
    title: 'Route Deviation & Inactivity Alerts',
    detail:
      'Geospatial corridor monitors detect significant route drift or unexpected prolonged stops.',
    icon: Route,
  },
  {
    title: 'NightGuard (22:00–05:00 IST)',
    detail:
      'Optional late-night check-ins, trusted-contact notifications, and well-lit transit hub suggestions without profiling.',
    icon: MoonStar,
  },
] as const;

export default function SafetyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-12 sm:px-6"
      >
        <div className="max-w-3xl space-y-3">
          <Badge variant="error">YATRI Shield &amp; NightGuard</Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight">
            Safety Engineered Into Every Trip State
          </h1>
          <p className="text-sm leading-relaxed text-[var(--yatri-muted)]">
            YATRI Shield combines identity verification, geospatial route monitoring, and trusted
            emergency contacts for both passengers and captains.
          </p>
        </div>

        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
          <div>
            <p className="font-semibold text-[#F59E0B]">Simulated Safety Services Disclosure</p>
            <p className="mt-1 text-xs text-[var(--yatri-muted)]">
              In local development and sandbox environments, SOS triggers and trusted-contact alerts
              create auditable simulated safety incidents inside YATRI. Direct emergency-service
              (112/PSAP) telephony is not enabled unless explicitly configured and verified.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {SHIELD_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Icon className="h-5 w-5 text-[#C4FA45]" /> {item.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{item.detail}</CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold">Configured NightGuard Well-Lit Hubs</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICEABLE_CITIES.flatMap((city) =>
              city.nightGuardSafeHubs.map((hub) => (
                <Card key={`${city.code}-${hub.name}`}>
                  <CardContent className="space-y-1 p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-semibold">{hub.name}</span>
                      <MapPin className="h-4 w-4 text-[#22C55E]" />
                    </div>
                    <p className="text-[#C4FA45]">{city.name}</p>
                    <p className="text-[var(--yatri-muted)]">{hub.lightingNote}</p>
                  </CardContent>
                </Card>
              )),
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/safety">
            <Button>
              <ShieldCheck className="h-4 w-4" /> Open Safety Center
            </Button>
          </Link>
          <Link href="/register">
            <Button variant="outline">Add Emergency Contacts</Button>
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
