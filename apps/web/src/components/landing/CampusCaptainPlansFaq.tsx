'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Download, GraduationCap, Mail, Phone, Sparkles, Truck } from 'lucide-react';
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

const SUBSCRIPTION_PLANS = [
  {
    name: 'Daily Pass',
    price: '₹49',
    credits: '2 discounted rides',
    note: '24-hour urban commuter pass',
  },
  {
    name: 'Weekly Pass',
    price: '₹199',
    credits: '10 discounted rides',
    note: 'Up to 15% off base fares',
  },
  {
    name: 'Monthly Pass',
    price: '₹699',
    credits: '40 discounted rides',
    note: 'Priority SmartMatch + FareLock',
  },
  {
    name: 'Student Pass',
    price: '₹399',
    credits: '35 campus rides',
    note: 'Requires verified college ID',
  },
  {
    name: 'Office Commute',
    price: '₹899',
    credits: '44 scheduled rides',
    note: 'Peak-hour protection',
  },
  {
    name: 'Family Pass',
    price: '₹1,299',
    credits: '60 shared credits',
    note: 'Up to 4 family members',
  },
] as const;

const FAQS = [
  {
    q: 'How does YATRI FareLock prevent sudden fare spikes?',
    a: 'When you request a FareLock quote, YATRI calculates your itemized fare in integer paise and signs it with an HMAC integrity token valid for a configurable window (60–600 seconds). Only explicit route edits, added stops, or excess waiting time adjust the locked estimate.',
  },
  {
    q: 'Are YATRI Shield SOS and Razorpay payments live or simulated in local dev?',
    a: 'In local development and demo mode, SOS alerts create clearly labeled simulated safety dispatches without dialing public emergency services, and Razorpay/UPI flows run against configurable sandbox/mock providers.',
  },
  {
    q: 'How does YATRI SmartMatch assign captains?',
    a: 'SmartMatch evaluates driver proximity, pickup ETA, vehicle capacity, acceptance history, daily workload fairness, and passenger preferences (such as EV priority) while using Redis locks to prevent double-assignment.',
  },
  {
    q: 'How are YATRI Green carbon savings calculated?',
    a: 'Carbon figures compare the selected vehicle category emission factor against a 148 gCO2/km reference petrol cab baseline. They are transparent software estimates, not direct tailpipe measurements.',
  },
] as const;

export function CampusCaptainPlansFaq() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section className="py-14 sm:py-16">
      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6">
        {/* Campus & Captain Split */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card glass>
            <CardHeader>
              <Badge variant="violet" className="w-fit">
                <GraduationCap className="h-3.5 w-3.5" /> YATRI Campus
              </Badge>
              <CardTitle className="pt-2 text-2xl">
                Student Mobility &amp; Semester Passes
              </CardTitle>
              <CardDescription>
                Verified college identity workflow, designated hostel &amp; academic block pickup
                hubs, group rides, and campus event shuttles.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Link href="/campus">
                <Button variant="secondary" size="sm">
                  Explore YATRI Campus
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="outline" size="sm">
                  Verify Student ID
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card glass>
            <CardHeader>
              <Badge variant="lime" className="w-fit">
                <Truck className="h-3.5 w-3.5" /> YATRI Captain
              </Badge>
              <CardTitle className="pt-2 text-2xl">Drive Smarter. Keep More.</CardTitle>
              <CardDescription>
                Transparent commission breakdowns, demand zone heatmaps, EV charging discovery, KYC
                document expiry reminders, and fleet partner support.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Link href="/become-a-captain">
                <Button variant="primary" size="sm">
                  Become a Captain
                </Button>
              </Link>
              <Link href="/services">
                <Button variant="outline" size="sm">
                  View Vehicle Requirements
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Subscription Plans */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="lime">
                <Sparkles className="h-3.5 w-3.5" /> YATRI Plus
              </Badge>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Configurable Mobility Passes
              </h2>
              <p className="mt-1 text-sm text-[var(--yatri-muted)]">
                Sample configurable subscription tiers with ride credits and FareLock discounts.
              </p>
            </div>
            <Link href="/plus">
              <Button variant="outline" size="sm">
                Compare All Plans
              </Button>
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <Card key={plan.name}>
                <CardHeader>
                  <div className="flex items-baseline justify-between">
                    <CardTitle className="text-base">{plan.name}</CardTitle>
                    <span className="font-display text-xl font-bold text-[#C4FA45]">
                      {plan.price}
                    </span>
                  </div>
                  <CardDescription>{plan.credits}</CardDescription>
                </CardHeader>
                <CardContent className="text-xs text-[var(--yatri-muted)]">{plan.note}</CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* FAQ + PWA & Contact */}
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-[var(--yatri-border)] bg-[var(--yatri-surface)]"
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={`faq-panel-${idx}`}
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 p-4 text-left font-display text-sm font-semibold"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180 text-[#C4FA45]' : ''}`}
                      />
                    </button>
                    {open && (
                      <div
                        id={`faq-panel-${idx}`}
                        className="border-t border-[var(--yatri-border)] px-4 py-3 text-xs leading-relaxed text-[var(--yatri-muted)]"
                      >
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Download className="h-5 w-5 text-[#C4FA45]" /> Install YATRI PWA
                </CardTitle>
                <CardDescription>
                  Use YATRI as an installable Progressive Web App with offline shell caching.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-[var(--yatri-muted)]">
                <p>
                  <strong className="text-[var(--yatri-fg)]">Desktop / Android Chrome:</strong>{' '}
                  Click the install icon in the address bar or menu &rarr; <em>Install YATRI</em>.
                </p>
                <p>
                  <strong className="text-[var(--yatri-fg)]">iOS Safari:</strong> Tap <em>Share</em>{' '}
                  &rarr; <em>Add to Home Screen</em>.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Contact YATRI Desk</CardTitle>
                <CardDescription>
                  Need assistance with bookings, campus onboarding, or fleets?
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-[var(--yatri-muted)]">
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#7965F5]" /> {YATRI_BRAND.supportEmail}
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#C4FA45]" /> Support Portal: 24/7 ticket triage
                </p>
                <Link href="/contact" className="inline-block pt-2">
                  <Button variant="outline" size="sm">
                    Open Contact Form
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
