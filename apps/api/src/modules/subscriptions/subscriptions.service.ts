import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PaymentMethod, SubscriptionPlanType } from '@yatri/types';
import { addSecondsIso } from '@yatri/utils';
import { PrismaService } from '../../common/prisma.service';
import { WalletService } from '../wallet/wallet.service';

export interface SubscriptionPlanConfig {
  id: string;
  planType: SubscriptionPlanType;
  name: string;
  description: string;
  pricePaise: number;
  durationDays: number;
  includedCredits: number;
  discountBps: number; // e.g. 2000 = 20% off eligible fares
  maxDiscountPerRidePaise: number;
  dailyRideLimit: number;
  requiresStudentEmail: boolean;
  isActive: boolean;
}

export interface SubscriptionUsageEntry {
  id: string;
  subscriptionId: string;
  rideId: string;
  discountSavedPaise: number;
  usedAtIso: string;
}

export interface UserSubscriptionRecord {
  id: string;
  userId: string;
  planId: string;
  planType: SubscriptionPlanType;
  planName: string;
  status: 'ACTIVE' | 'CANCELLED' | 'EXPIRED';
  autoRenew: boolean;
  paymentMethod: PaymentMethod;
  pricePaidPaise: number;
  remainingCredits: number;
  dailyRideLimit: number;
  usedTodayCount: number;
  startsAtIso: string;
  expiresAtIso: string;
  expiryWarning: boolean;
  cancelledAtIso: string | null;
}

const DEFAULT_PLANS: SubscriptionPlanConfig[] = [
  {
    id: 'plan-daily',
    planType: SubscriptionPlanType.DAILY,
    name: 'YATRI Daily Hop Pass',
    description: '24-hour flat commute savings for short bike, auto & EV trips.',
    pricePaise: 4900,
    durationDays: 1,
    includedCredits: 4,
    discountBps: 2500,
    maxDiscountPerRidePaise: 3000,
    dailyRideLimit: 4,
    requiresStudentEmail: false,
    isActive: true,
  },
  {
    id: 'plan-weekly',
    planType: SubscriptionPlanType.WEEKLY,
    name: 'YATRI Weekly Saver',
    description: '7-day commuter bundle covering 12 discounted trips across city zones.',
    pricePaise: 19900,
    durationDays: 7,
    includedCredits: 12,
    discountBps: 2000,
    maxDiscountPerRidePaise: 4000,
    dailyRideLimit: 4,
    requiresStudentEmail: false,
    isActive: true,
  },
  {
    id: 'plan-monthly',
    planType: SubscriptionPlanType.MONTHLY,
    name: 'YATRI Plus Monthly',
    description: '30 days of zero surge surcharge up to 1.5x and 35 discounted rides.',
    pricePaise: 49900,
    durationDays: 30,
    includedCredits: 35,
    discountBps: 2000,
    maxDiscountPerRidePaise: 5000,
    dailyRideLimit: 4,
    requiresStudentEmail: false,
    isActive: true,
  },
  {
    id: 'plan-student',
    planType: SubscriptionPlanType.STUDENT,
    name: 'YATRI Campus Student Pass',
    description: 'Discounted monthly campus pass requiring verified .edu / college email.',
    pricePaise: 24900,
    durationDays: 30,
    includedCredits: 40,
    discountBps: 3000,
    maxDiscountPerRidePaise: 4500,
    dailyRideLimit: 4,
    requiresStudentEmail: true,
    isActive: true,
  },
  {
    id: 'plan-office',
    planType: SubscriptionPlanType.OFFICE_COMMUTE,
    name: 'YATRI Office Commute Pass',
    description: 'Tailored weekday morning & evening peak commute credits.',
    pricePaise: 69900,
    durationDays: 30,
    includedCredits: 44,
    discountBps: 2200,
    maxDiscountPerRidePaise: 6000,
    dailyRideLimit: 2,
    requiresStudentEmail: false,
    isActive: true,
  },
  {
    id: 'plan-family',
    planType: SubscriptionPlanType.FAMILY,
    name: 'YATRI Family Mobility Pass',
    description: 'Shared monthly credits usable across guest and family bookings.',
    pricePaise: 89900,
    durationDays: 30,
    includedCredits: 60,
    discountBps: 2000,
    maxDiscountPerRidePaise: 6000,
    dailyRideLimit: 6,
    requiresStudentEmail: false,
    isActive: true,
  },
];

@Injectable()
export class SubscriptionsService {
  private readonly plans = new Map<SubscriptionPlanType, SubscriptionPlanConfig>(
    DEFAULT_PLANS.map((p) => [p.planType, p]),
  );
  private readonly userSubs = new Map<string, UserSubscriptionRecord[]>();
  private readonly usageLogs = new Map<string, SubscriptionUsageEntry[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
  ) {}

  listPlans(includeInactive = false): SubscriptionPlanConfig[] {
    const all = [...this.plans.values()];
    return includeInactive ? all : all.filter((p) => p.isActive);
  }

  configurePlan(config: SubscriptionPlanConfig): SubscriptionPlanConfig {
    this.plans.set(config.planType, config);
    return config;
  }

  async purchase(
    userId: string,
    input: {
      planType: SubscriptionPlanType;
      autoRenew: boolean;
      paymentMethod: PaymentMethod;
      studentVerifiedEmail?: string;
    },
  ): Promise<UserSubscriptionRecord> {
    const plan = this.plans.get(input.planType);
    if (!plan || !plan.isActive) {
      throw new NotFoundException(`Subscription plan ${input.planType} is unavailable`);
    }

    if (plan.requiresStudentEmail) {
      const email = input.studentVerifiedEmail?.toLowerCase() ?? '';
      if (!email.endsWith('.edu') && !email.includes('.edu.') && !email.includes('.ac.in')) {
        throw new BadRequestException({
          code: 'STUDENT_ELIGIBILITY_REQUIRED',
          message: 'Student Pass requires a verified institutional (.edu / .ac.in) email',
        });
      }
    }

    if (input.paymentMethod === PaymentMethod.WALLET) {
      await this.walletService.applyLedgerEntry({
        userId,
        type: 'DEBIT',
        amountPaise: plan.pricePaise,
        referenceType: 'SUBSCRIPTION_PURCHASE',
        referenceId: plan.id,
        idempotencyKey: `sub_${userId}_${plan.planType}_${Math.floor(Date.now() / 1000)}`,
        description: `Purchased ${plan.name}`,
        isSandbox: true,
      });
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAtIso = addSecondsIso(now, plan.durationDays * 86_400);

    const record: UserSubscriptionRecord = {
      id: `sub_${randomUUID()}`,
      userId,
      planId: plan.id,
      planType: plan.planType,
      planName: plan.name,
      status: 'ACTIVE',
      autoRenew: input.autoRenew,
      paymentMethod: input.paymentMethod,
      pricePaidPaise: plan.pricePaise,
      remainingCredits: plan.includedCredits,
      dailyRideLimit: plan.dailyRideLimit,
      usedTodayCount: 0,
      startsAtIso: nowIso,
      expiresAtIso,
      expiryWarning: plan.durationDays <= 3,
      cancelledAtIso: null,
    };

    const existing = this.userSubs.get(userId) ?? [];
    for (const s of existing) {
      if (s.status === 'ACTIVE') {
        s.status = 'CANCELLED';
        s.cancelledAtIso = nowIso;
      }
    }
    existing.unshift(record);
    this.userSubs.set(userId, existing);
    return record;
  }

  getMySubscriptions(userId: string) {
    const subs = this.userSubs.get(userId) ?? [];
    const active = subs.find((s) => s.status === 'ACTIVE') ?? null;
    if (active && Date.now() >= Date.parse(active.expiresAtIso)) {
      active.status = 'EXPIRED';
    }
    const now = Date.now();
    for (const s of subs) {
      const daysLeft = (Date.parse(s.expiresAtIso) - now) / (1000 * 60 * 60 * 24);
      s.expiryWarning = s.status === 'ACTIVE' && daysLeft <= 3;
    }

    const activeUsage = active ? (this.usageLogs.get(active.id) ?? []) : [];
    const totalSavedPaise = activeUsage.reduce((acc, u) => acc + u.discountSavedPaise, 0);

    return {
      activeSubscription: active,
      history: subs,
      usageHistory: activeUsage,
      totalSavedPaise,
      dbConnected: this.prisma.isConnected(),
    };
  }

  redeemCredit(userId: string, rideId: string, discountSavedPaise = 2500) {
    const subs = this.userSubs.get(userId) ?? [];
    const active = subs.find((s) => s.status === 'ACTIVE');
    if (!active) {
      throw new BadRequestException('No active YATRI Plus subscription found');
    }
    if (Date.now() >= Date.parse(active.expiresAtIso)) {
      active.status = 'EXPIRED';
      throw new BadRequestException('Subscription has expired');
    }
    if (active.remainingCredits <= 0) {
      throw new BadRequestException('No remaining ride credits on active subscription');
    }
    if (active.usedTodayCount >= active.dailyRideLimit) {
      throw new BadRequestException('Daily subscription ride limit reached');
    }

    active.remainingCredits -= 1;
    active.usedTodayCount += 1;

    const entry: SubscriptionUsageEntry = {
      id: `usg_${randomUUID()}`,
      subscriptionId: active.id,
      rideId,
      discountSavedPaise,
      usedAtIso: new Date().toISOString(),
    };
    const list = this.usageLogs.get(active.id) ?? [];
    list.unshift(entry);
    this.usageLogs.set(active.id, list);

    return { subscription: active, usage: entry };
  }

  cancelActive(userId: string): UserSubscriptionRecord {
    const subs = this.userSubs.get(userId) ?? [];
    const active = subs.find((s) => s.status === 'ACTIVE');
    if (!active) {
      throw new NotFoundException('No active subscription to cancel');
    }
    active.status = 'CANCELLED';
    active.autoRenew = false;
    active.cancelledAtIso = new Date().toISOString();
    return active;
  }
}
