import Link from 'next/link';
import { Banknote, FileCheck2, Map, ShieldCheck, Zap } from 'lucide-react';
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

const ONBOARDING_STEPS = [
  'Register with mobile OTP and driving licence details',
  'Submit vehicle registration (RC), insurance, and category compliance docs',
  'Complete admin KYC approval workflow with automated expiry tracking',
  'Go online in the Captain Portal to receive SmartMatch requests and track payouts',
] as const;

export default function BecomeACaptainPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-12 sm:px-6"
      >
        <div className="max-w-3xl space-y-3">
          <Badge variant="lime">YATRI Captain Program</Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight">
            Drive With Fair Matching &amp; Transparent Payouts
          </h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            YATRI SmartMatch balances acceptance reliability and daily workload fairness, while
            giving captains clear trip-by-trip commission and demand heatmap visibility.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <FileCheck2 className="h-5 w-5 text-[#C4FA45]" />
              <CardTitle className="pt-2 text-base">Guided KYC</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Document verification status and automated expiry reminders.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Banknote className="h-5 w-5 text-[#22C55E]" />
              <CardTitle className="pt-2 text-base">Clear Ledger</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Daily, weekly, and monthly earnings with itemized commission.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Map className="h-5 w-5 text-[#7965F5]" />
              <CardTitle className="pt-2 text-base">SmartDemand Zones</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Hourly demand heatmaps with documented prediction confidence.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Zap className="h-5 w-5 text-[#C4FA45]" />
              <CardTitle className="pt-2 text-base">EV &amp; Fleet Support</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Charging station discovery and fleet organization assignments.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        <Card glass>
          <CardHeader>
            <CardTitle>Captain Onboarding Checklist</CardTitle>
            <CardDescription>Four steps from registration to verified dispatch.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {ONBOARDING_STEPS.map((step, i) => (
              <div key={step} className="flex items-center gap-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#C4FA45] text-xs font-bold text-[#10151E]">
                  {i + 1}
                </span>
                <span>{step}</span>
              </div>
            ))}
            <div className="flex flex-wrap gap-3 pt-4">
              <Link href="/register">
                <Button>Register as Captain</Button>
              </Link>
              <Link href="/safety">
                <Button variant="outline">
                  <ShieldCheck className="h-4 w-4" /> Driver Safety Standards
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
