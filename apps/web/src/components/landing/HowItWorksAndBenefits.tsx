import { Cpu, Lock, MapPin, ShieldCheck, Smartphone, Wallet } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@yatri/ui';

const STEPS = [
  {
    step: '01',
    title: 'Pin Pickup & Destination',
    detail:
      'Use consented geolocation, saved hubs, or multi-stop route planning with instant OSM previews.',
    icon: MapPin,
  },
  {
    step: '02',
    title: 'Lock Your Fare',
    detail:
      'YATRI FareLock seals your itemized INR breakdown with a cryptographic signature before dispatch.',
    icon: Lock,
  },
  {
    step: '03',
    title: 'SmartMatch Dispatch',
    detail:
      'Explainable multi-factor matching assigns verified captains fairly without double-booking.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'OTP-Verified Ride & Receipt',
    detail:
      'Start trips with a 4-digit OTP, track live progress, and settle via Wallet, UPI, Razorpay, or Cash.',
    icon: Smartphone,
  },
] as const;

const BENEFITS = [
  {
    title: 'Smarter Dispatch & Pricing',
    detail:
      'Integer-paise arithmetic eliminates rounding drift, while bounded surge multipliers prevent surprise spikes.',
    icon: Wallet,
  },
  {
    title: 'Safer By Architecture',
    detail:
      'Expiring trip-share tokens, route deviation monitors, and NightGuard check-ins built into every ride.',
    icon: ShieldCheck,
  },
  {
    title: 'Greener City Corridors',
    detail:
      'Zero-tailpipe EV priority, Pool route overlap matching, and transparent modeled carbon savings.',
    icon: Cpu,
  },
] as const;

export function HowItWorksAndBenefits() {
  return (
    <section className="border-b border-[var(--yatri-border)] py-14 sm:py-16">
      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold tracking-tight">How YATRI Works</h2>
          <p className="mt-2 text-sm text-[var(--yatri-muted)]">
            Four transparent steps from route estimate to verified digital invoice.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-widest text-[#C4FA45]">
                      STEP {item.step}
                    </span>
                    <Icon className="h-5 w-5 text-[#7965F5]" aria-hidden="true" />
                  </div>
                  <CardTitle className="pt-2 text-base">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{item.detail}</CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <Card key={b.title} glass>
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="rounded-xl bg-[#C4FA45]/15 p-2.5 text-[#C4FA45]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold">{b.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--yatri-muted)]">
                      {b.detail}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
