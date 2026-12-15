'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Sparkles } from 'lucide-react';
import { formatInrFromPaise } from '@yatri/utils/currency';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
} from '@yatri/ui';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

const PLANS = [
  {
    code: 'DAILY',
    name: 'Daily Pass',
    pricePaise: 4900,
    credits: 2,
    discountPct: 12,
    eligibility: 'All passengers',
    features: ['2 discounted rides / 24h', '12% off fare subtotal', 'Instant wallet activation'],
  },
  {
    code: 'WEEKLY',
    name: 'Weekly Pass',
    pricePaise: 19900,
    credits: 10,
    discountPct: 15,
    eligibility: 'All passengers',
    features: ['10 ride credits / 7 days', '15% fare discount', 'Priority SmartMatch window'],
  },
  {
    code: 'MONTHLY',
    name: 'Monthly Pass',
    pricePaise: 69900,
    credits: 40,
    discountPct: 18,
    eligibility: 'All passengers',
    features: ['40 ride credits / 30 days', '18% fare discount', '10-minute FareLock window'],
  },
  {
    code: 'STUDENT',
    name: 'Student Pass',
    pricePaise: 39900,
    credits: 35,
    discountPct: 25,
    eligibility: 'Verified YATRI Campus accounts',
    features: [
      '35 campus & city credits',
      '25% discount on Campus & Pool',
      'Semester renewal option',
    ],
  },
  {
    code: 'OFFICE_COMMUTE',
    name: 'Office Commute Pass',
    pricePaise: 89900,
    credits: 44,
    discountPct: 20,
    eligibility: 'Recurring commute schedules',
    features: ['44 weekday commute credits', 'Peak surge cap protection', 'Expense invoice export'],
  },
  {
    code: 'FAMILY',
    name: 'Family Pass',
    pricePaise: 129900,
    credits: 60,
    discountPct: 20,
    eligibility: 'Shared up to 4 members',
    features: ['60 pooled ride credits', 'Shared NightGuard alerts', 'Unified monthly billing'],
  },
] as const;

export default function PlusPlansPage() {
  const [ridesPerMonth, setRidesPerMonth] = useState(24);
  const avgFarePaise = 15000; // ₹150 baseline sample trip

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-12 sm:px-6"
      >
        <div className="max-w-3xl space-y-3">
          <Badge variant="lime">
            <Sparkles className="h-3.5 w-3.5" /> YATRI Plus
          </Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight">
            Configurable Mobility Subscriptions
          </h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Plans, ride credits, discount caps, and eligibility rules are database-configured by
            administrators rather than hardcoded.
          </p>
        </div>

        <Card glass>
          <CardContent className="flex flex-wrap items-center justify-between gap-6 p-5">
            <div className="max-w-md space-y-2">
              <Label htmlFor="plus-rides-slider">
                Estimate monthly savings ({ridesPerMonth} rides/month at ₹150 avg fare)
              </Label>
              <input
                id="plus-rides-slider"
                type="range"
                min={4}
                max={60}
                value={ridesPerMonth}
                onChange={(e) => setRidesPerMonth(Number(e.target.value))}
                className="w-full accent-[#C4FA45]"
              />
            </div>
            <div className="text-right">
              <p className="text-xs text-[var(--yatri-muted)]">Pay-as-you-go monthly spend</p>
              <p className="font-display text-2xl font-bold">
                {formatInrFromPaise(ridesPerMonth * avgFarePaise)}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const coveredRides = Math.min(ridesPerMonth, plan.credits);
            const grossDiscount = Math.round(
              coveredRides * avgFarePaise * (plan.discountPct / 100),
            );
            const netDelta = grossDiscount - plan.pricePaise;
            return (
              <Card key={plan.code} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-baseline justify-between">
                    <CardTitle>{plan.name}</CardTitle>
                    <span className="font-display text-2xl font-bold text-[#C4FA45]">
                      {formatInrFromPaise(plan.pricePaise)}
                    </span>
                  </div>
                  <CardDescription>{plan.eligibility}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <ul className="space-y-2">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-[#22C55E]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-xl bg-[var(--yatri-surface-elevated)] p-3">
                    <span className="text-[var(--yatri-muted)]">
                      Est. net savings at {ridesPerMonth} rides:
                    </span>
                    <p
                      className={`font-semibold ${netDelta > 0 ? 'text-[#22C55E]' : 'text-[var(--yatri-muted)]'}`}
                    >
                      {netDelta > 0
                        ? `+${formatInrFromPaise(netDelta)} saved`
                        : 'Better for lighter usage'}
                    </p>
                  </div>
                  <Link href="/dashboard/plus" className="block">
                    <Button className="w-full" variant="outline">
                      Manage in Dashboard
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
