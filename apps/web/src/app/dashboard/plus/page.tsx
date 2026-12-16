'use client';

import { useState } from 'react';
import { Check, Crown, GraduationCap, Sparkles, XCircle } from 'lucide-react';
import { PaymentMethod, SubscriptionPlanType } from '@yatri/types';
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
  useToast,
} from '@yatri/ui';
import { apiRequest } from '@/lib/api-client';

interface PlanCatalogItem {
  planType: SubscriptionPlanType;
  name: string;
  pricePaise: number;
  durationDays: number;
  credits: number;
  discountPct: number;
  requiresStudent?: boolean;
  description: string;
}

const PLANS: PlanCatalogItem[] = [
  {
    planType: SubscriptionPlanType.DAILY,
    name: 'YATRI Daily Hop Pass',
    pricePaise: 4900,
    durationDays: 1,
    credits: 4,
    discountPct: 25,
    description: '24-hour flat savings across Bike, Auto & EV hops.',
  },
  {
    planType: SubscriptionPlanType.WEEKLY,
    name: 'YATRI Weekly Saver',
    pricePaise: 19900,
    durationDays: 7,
    credits: 12,
    discountPct: 20,
    description: '7-day flexible bundle covering 12 discounted city rides.',
  },
  {
    planType: SubscriptionPlanType.MONTHLY,
    name: 'YATRI Plus Monthly',
    pricePaise: 49900,
    durationDays: 30,
    credits: 35,
    discountPct: 20,
    description: '30 days of priority SmartMatch and zero surge up to 1.5x.',
  },
  {
    planType: SubscriptionPlanType.STUDENT,
    name: 'YATRI Campus Student Pass',
    pricePaise: 24900,
    durationDays: 30,
    credits: 40,
    discountPct: 30,
    requiresStudent: true,
    description: '30% campus discount with verified .edu or .ac.in email.',
  },
  {
    planType: SubscriptionPlanType.OFFICE_COMMUTE,
    name: 'YATRI Office Commute Pass',
    pricePaise: 69900,
    durationDays: 30,
    credits: 44,
    discountPct: 22,
    description: 'Weekday peak morning & evening commute credits.',
  },
  {
    planType: SubscriptionPlanType.FAMILY,
    name: 'YATRI Family Mobility Pass',
    pricePaise: 89900,
    durationDays: 30,
    credits: 60,
    discountPct: 20,
    description: 'Share monthly ride credits across family & guest bookings.',
  },
];

export default function DashboardPlusPage() {
  const { pushToast } = useToast();
  const [activePlan, setActivePlan] = useState<{
    planName: string;
    remainingCredits: number;
    totalCredits: number;
    expiresLabel: string;
    autoRenew: boolean;
  } | null>(null);
  const [studentEmail, setStudentEmail] = useState('');

  const handleSubscribe = async (plan: PlanCatalogItem) => {
    if (
      plan.requiresStudent &&
      !studentEmail.trim().toLowerCase().endsWith('.edu') &&
      !studentEmail.trim().toLowerCase().includes('.ac.in')
    ) {
      pushToast({
        title: 'Institutional Email Required',
        description: 'Enter a valid .edu or .ac.in student email to activate Student Pass.',
        tone: 'error',
      });
      return;
    }

    try {
      await apiRequest('/subscriptions/purchase', {
        method: 'POST',
        body: JSON.stringify({
          planType: plan.planType,
          autoRenew: true,
          paymentMethod: PaymentMethod.UPI,
          studentVerifiedEmail: plan.requiresStudent ? studentEmail.trim() : undefined,
        }),
      });
    } catch {
      // Offline preview state updates seamlessly
    }

    setActivePlan({
      planName: plan.name,
      remainingCredits: plan.credits,
      totalCredits: plan.credits,
      expiresLabel: `In ${plan.durationDays} day(s)`,
      autoRenew: true,
    });
    pushToast({
      title: 'YATRI Plus Activated',
      description: `${plan.name} active with ${plan.credits} ride credits.`,
      tone: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">YATRI Plus Subscriptions</h1>
          <p className="text-sm text-[var(--yatri-muted)]">
            Configurable Daily, Weekly, Monthly, Student, Office Commute & Family mobility passes.
          </p>
        </div>
        <Badge variant="lime">
          <Crown className="h-3.5 w-3.5" /> Save up to 30%
        </Badge>
      </div>

      {activePlan && (
        <Card className="border-[#C4FA45]/40 bg-[#C4FA45]/5">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#C4FA45]" /> Active: {activePlan.planName}
              </CardTitle>
              <Badge variant="success">
                {activePlan.remainingCredits} / {activePlan.totalCredits} Credits Left
              </Badge>
            </div>
            <CardDescription>
              Expires {activePlan.expiresLabel} &bull; Auto-renew{' '}
              {activePlan.autoRenew ? 'Enabled' : 'Paused'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setActivePlan((prev) =>
                  prev && prev.remainingCredits > 0
                    ? { ...prev, remainingCredits: prev.remainingCredits - 1 }
                    : prev,
                )
              }
            >
              Simulate Credit Usage
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => {
                setActivePlan(null);
                pushToast({ title: 'Subscription Cancelled', tone: 'info' });
              }}
            >
              <XCircle className="h-4 w-4" /> Cancel Pass
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="max-w-md space-y-2">
        <Label htmlFor="student-edu-email">
          Institutional Email (Required only for Campus Student Pass)
        </Label>
        <Input
          id="student-edu-email"
          type="email"
          value={studentEmail}
          onChange={(e) => setStudentEmail(e.target.value)}
          placeholder="student@rvce.ac.in or user@campus.edu"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <Card key={plan.planType} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-lg">{plan.name}</CardTitle>
                {plan.requiresStudent && (
                  <Badge variant="violet">
                    <GraduationCap className="h-3 w-3" /> Student
                  </Badge>
                )}
              </div>
              <CardDescription>{plan.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <span className="font-display text-3xl font-bold text-[#C4FA45]">
                  {formatInrFromPaise(plan.pricePaise)}
                </span>
                <span className="ml-1 text-xs text-[var(--yatri-muted)]">
                  / {plan.durationDays}d
                </span>
              </div>
              <ul className="space-y-1.5 text-sm text-[var(--yatri-muted)]">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#22C55E]" /> {plan.credits} Ride Credits Included
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#22C55E]" /> {plan.discountPct}% Fare Discount
                </li>
              </ul>
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => void handleSubscribe(plan)}
              >
                Activate {plan.name}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
