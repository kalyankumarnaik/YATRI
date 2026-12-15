import Link from 'next/link';
import { Cpu, Leaf, ShieldCheck } from 'lucide-react';
import { YATRI_BRAND } from '@yatri/config';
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

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-4 py-12 sm:px-6"
      >
        <div className="space-y-3">
          <Badge variant="violet">About YATRI</Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight">{YATRI_BRAND.tagline}</h1>
          <p className="text-sm leading-relaxed text-[var(--yatri-muted)]">
            YATRI is an urban mobility architecture built around transparent pricing, fair driver
            dispatch, passenger and captain safety, and electric-first urban sustainability.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <Card>
            <CardHeader>
              <Cpu className="h-5 w-5 text-[#C4FA45]" />
              <CardTitle className="pt-2">Smarter</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Explainable SmartMatch scoring, cryptographic FareLock quotes, and Scikit-learn
                demand forecasting with deterministic fallbacks.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <ShieldCheck className="h-5 w-5 text-[#7965F5]" />
              <CardTitle className="pt-2">Safer</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                OTP trip verification, revocable live share links, route deviation alerts, and
                optional NightGuard late-night check-ins.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Leaf className="h-5 w-5 text-[#22C55E]" />
              <CardTitle className="pt-2">Greener</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Dedicated EV rides, route-overlap Pool matching, Campus shuttles, and documented
                carbon savings estimation.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-3">
          <Link href="/book">
            <Button>Try Ride Estimator</Button>
          </Link>
          <Link href="/contact">
            <Button variant="outline">Contact Team</Button>
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
