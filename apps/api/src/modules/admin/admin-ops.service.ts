import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { SERVICEABLE_CITIES, VEHICLE_CATEGORIES } from '@yatri/config';
import { VehicleCategoryCode } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RefundsService } from '../refunds/refunds.service';
import { AdminService } from './admin.service';

export interface CategoryGovernanceRecord {
  code: VehicleCategoryCode;
  name: string;
  baseFarePaise: number;
  perKmPaise: number;
  isActive: boolean;
  maxSurgeBps: number;
}

export interface ZoneGovernanceRecord {
  cityCode: string;
  cityName: string;
  isServiceable: boolean;
  demandMultiplierCapBps: number;
}

export interface PricingRuleRecord {
  id: string;
  category: VehicleCategoryCode;
  cityCode: string;
  baseFarePaise: number;
  perKmPaise: number;
  perMinPaise: number;
  maxDemandMultiplierBps: number;
  createdBy: string;
  createdAtIso: string;
}

export interface PromoCodeRecord {
  code: string;
  discountPct: number;
  maxDiscountPaise: number;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  expiresAtIso: string;
}

@Injectable()
export class AdminOpsService {
  private readonly categories = new Map<VehicleCategoryCode, CategoryGovernanceRecord>(
    Object.values(VEHICLE_CATEGORIES).map((c) => [
      c.code,
      {
        code: c.code,
        name: c.name,
        baseFarePaise: c.baseFarePaise,
        perKmPaise: c.perKmPaise,
        isActive: true,
        maxSurgeBps: 20_000,
      },
    ]),
  );

  private readonly zones = new Map<string, ZoneGovernanceRecord>(
    SERVICEABLE_CITIES.map((city) => [
      city.code,
      {
        cityCode: city.code,
        cityName: city.name,
        isServiceable: true,
        demandMultiplierCapBps: 20_000,
      },
    ]),
  );

  private readonly pricingRules: PricingRuleRecord[] = [];
  private readonly promos = new Map<string, PromoCodeRecord>([
    [
      'YATRIGREEN',
      {
        code: 'YATRIGREEN',
        discountPct: 15,
        maxDiscountPaise: 5000,
        usageLimit: 10_000,
        usedCount: 0,
        isActive: true,
        expiresAtIso: '2027-12-31T23:59:59.000Z',
      },
    ],
  ]);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adminService: AdminService,
    private readonly refundsService: RefundsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  listCategories(): CategoryGovernanceRecord[] {
    return [...this.categories.values()];
  }

  updateCategory(
    actorId: string,
    code: VehicleCategoryCode,
    patch: { isActive?: boolean; maxSurgeBps?: number },
  ): CategoryGovernanceRecord {
    const existing = this.categories.get(code);
    if (!existing) {
      throw new BadRequestException(`Unknown vehicle category: ${code}`);
    }
    if (
      patch.maxSurgeBps !== undefined &&
      (patch.maxSurgeBps < 10_000 || patch.maxSurgeBps > 30_000)
    ) {
      throw new BadRequestException(
        'Demand surge cap must stay between 1.0x (10000) and 3.0x (30000)',
      );
    }
    const updated: CategoryGovernanceRecord = {
      ...existing,
      isActive: patch.isActive ?? existing.isActive,
      maxSurgeBps: patch.maxSurgeBps ?? existing.maxSurgeBps,
    };
    this.categories.set(code, updated);
    this.adminService.recordAudit(
      actorId,
      'CATEGORY_UPDATED',
      'VehicleCategory',
      code,
      `active=${updated.isActive}, maxSurgeBps=${updated.maxSurgeBps}`,
    );
    return updated;
  }

  listZones(): ZoneGovernanceRecord[] {
    return [...this.zones.values()];
  }

  updateZone(
    actorId: string,
    cityCode: string,
    patch: { isServiceable?: boolean; demandMultiplierCapBps?: number },
  ): ZoneGovernanceRecord {
    const code = cityCode.toUpperCase();
    const existing = this.zones.get(code);
    if (!existing) {
      throw new BadRequestException(`Unknown city zone: ${code}`);
    }
    const updated: ZoneGovernanceRecord = {
      ...existing,
      isServiceable: patch.isServiceable ?? existing.isServiceable,
      demandMultiplierCapBps: patch.demandMultiplierCapBps ?? existing.demandMultiplierCapBps,
    };
    this.zones.set(code, updated);
    this.adminService.recordAudit(
      actorId,
      'SERVICE_ZONE_UPDATED',
      'ServiceZone',
      code,
      `serviceable=${updated.isServiceable}, surgeCap=${updated.demandMultiplierCapBps}`,
    );
    return updated;
  }

  createPricingRule(
    actorId: string,
    input: {
      category: VehicleCategoryCode;
      cityCode: string;
      baseFarePaise: number;
      perKmPaise: number;
      perMinPaise: number;
      maxDemandMultiplierBps: number;
    },
  ): PricingRuleRecord {
    if (input.maxDemandMultiplierBps < 10_000 || input.maxDemandMultiplierBps > 30_000) {
      throw new BadRequestException('maxDemandMultiplierBps must be between 10000 and 30000');
    }
    const rule: PricingRuleRecord = {
      id: `pr_${randomUUID()}`,
      ...input,
      cityCode: input.cityCode.toUpperCase(),
      createdBy: actorId,
      createdAtIso: new Date().toISOString(),
    };
    this.pricingRules.unshift(rule);
    this.adminService.recordAudit(
      actorId,
      'PRICING_RULE_CREATED',
      'PricingRule',
      rule.id,
      `${rule.cityCode} ${rule.category}: base=${rule.baseFarePaise}`,
    );
    return rule;
  }

  listPricingRules(): PricingRuleRecord[] {
    return [...this.pricingRules];
  }

  listPromos(): PromoCodeRecord[] {
    return [...this.promos.values()];
  }

  createPromo(
    actorId: string,
    input: {
      code: string;
      discountPct: number;
      maxDiscountPaise: number;
      usageLimit?: number;
      expiresAtIso: string;
    },
  ): PromoCodeRecord {
    const norm = input.code.trim().toUpperCase();
    if (this.promos.has(norm)) {
      throw new ConflictException(`Promo code ${norm} already exists`);
    }
    const promo: PromoCodeRecord = {
      code: norm,
      discountPct: input.discountPct,
      maxDiscountPaise: input.maxDiscountPaise,
      usageLimit: input.usageLimit ?? 5000,
      usedCount: 0,
      isActive: true,
      expiresAtIso: input.expiresAtIso,
    };
    this.promos.set(norm, promo);
    this.adminService.recordAudit(
      actorId,
      'PROMO_CREATED',
      'PromoCode',
      norm,
      `${promo.discountPct}% up to ${promo.maxDiscountPaise} paise`,
    );
    return promo;
  }

  async broadcastCampaign(
    actorId: string,
    input: { targetUserIds: string[]; title: string; body: string },
  ) {
    const results = [];
    for (const userId of input.targetUserIds) {
      const res = await this.notificationsService.send({
        userId,
        channel: 'IN_APP',
        category: 'SUPPORT_UPDATE',
        title: input.title,
        body: input.body,
        deduplicationKey: `camp_${actorId}_${userId}_${input.title}`,
      });
      results.push(res.receipt.status);
    }
    this.adminService.recordAudit(
      actorId,
      'NOTIFICATION_CAMPAIGN_SENT',
      'NotificationCampaign',
      `camp-${Date.now()}`,
      `Sent "${input.title}" to ${input.targetUserIds.length} recipient(s)`,
    );
    return {
      recipientsCount: input.targetUserIds.length,
      statuses: results,
    };
  }

  async processRefundBatch(actorId: string, refundId: string) {
    const processed = await this.refundsService.processRefund(refundId, actorId);
    this.adminService.recordAudit(
      actorId,
      'REFUND_PROCESSED',
      'Refund',
      refundId,
      `Settled ${processed.amountPaise} paise`,
    );
    return processed;
  }

  getSystemHealth() {
    const mem = process.memoryUsage();
    return {
      status: 'HEALTHY',
      uptimeSeconds: Math.round(process.uptime()),
      rssMb: Math.round(mem.rss / (1024 * 1024)),
      heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
      databaseMode: this.prisma.isConnected() ? 'postgres' : 'memory-sandbox',
      simulatedAdaptersActive: true,
      timestampIso: new Date().toISOString(),
    };
  }
}
