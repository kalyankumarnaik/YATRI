import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { VerificationStatus } from '@yatri/types';
import { toCsv } from '@yatri/utils';
import { PrismaService } from '../../common/prisma.service';
import { AuthRepository } from '../auth/auth.repository';
import { DriversService } from '../drivers/drivers.service';

export interface FeatureFlagRecord {
  key: string;
  description: string;
  enabled: boolean;
  rolloutPct: number;
  updatedBy: string;
  updatedAtIso: string;
}

export interface SystemConfigEntry {
  key: string;
  value: string;
  category: string;
  updatedBy: string;
  updatedAtIso: string;
}

export interface FraudCaseRecord {
  id: string;
  targetUserId: string;
  reason: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'UNDER_INVESTIGATION' | 'CLEARED' | 'CONFIRMED_ABUSE';
  openedBy: string;
  createdAtIso: string;
}

export interface AdminAuditLogEntry {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAtIso: string;
}

@Injectable()
export class AdminService {
  private readonly flags = new Map<string, FeatureFlagRecord>([
    [
      'smartmatch_v2',
      {
        key: 'smartmatch_v2',
        description: 'Weighted SmartMatch with EV affinity and fairness balancing',
        enabled: true,
        rolloutPct: 100,
        updatedBy: 'system',
        updatedAtIso: '2026-12-01T00:00:00.000Z',
      },
    ],
    [
      'farelock_enabled',
      {
        key: 'farelock_enabled',
        description: 'Allow passengers to lock quotes for 5 minutes prior to dispatch',
        enabled: true,
        rolloutPct: 100,
        updatedBy: 'system',
        updatedAtIso: '2026-12-01T00:00:00.000Z',
      },
    ],
    [
      'nightguard_checkins',
      {
        key: 'nightguard_checkins',
        description: 'Prompt automatic safety check-ins during 22:00–05:00 local window',
        enabled: true,
        rolloutPct: 100,
        updatedBy: 'system',
        updatedAtIso: '2026-12-01T00:00:00.000Z',
      },
    ],
  ]);

  private readonly sysConfig = new Map<string, SystemConfigEntry>([
    [
      'max_surge_multiplier_bps',
      {
        key: 'max_surge_multiplier_bps',
        value: '20000',
        category: 'PRICING',
        updatedBy: 'system',
        updatedAtIso: '2026-12-01T00:00:00.000Z',
      },
    ],
    [
      'platform_commission_bps',
      {
        key: 'platform_commission_bps',
        value: '1500',
        category: 'FINANCE',
        updatedBy: 'system',
        updatedAtIso: '2026-12-01T00:00:00.000Z',
      },
    ],
  ]);

  private readonly fraudCases: FraudCaseRecord[] = [];
  private readonly auditLogs: AdminAuditLogEntry[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly authRepo: AuthRepository,
    private readonly driversService: DriversService,
  ) {}

  recordAudit(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    summary: string,
  ): AdminAuditLogEntry {
    const entry: AdminAuditLogEntry = {
      id: `aud_${randomUUID()}`,
      actorId,
      action,
      entityType,
      entityId,
      summary,
      createdAtIso: new Date().toISOString(),
    };
    this.auditLogs.unshift(entry);
    return entry;
  }

  listUsers() {
    return this.authRepo.listUsers();
  }

  async updateUserStatus(actorId: string, targetUserId: string, isActive: boolean) {
    const updated = await this.authRepo.setUserActiveStatus(targetUserId, isActive);
    if (!updated) {
      throw new NotFoundException('User not found');
    }
    this.recordAudit(
      actorId,
      isActive ? 'USER_REACTIVATED' : 'USER_SUSPENDED',
      'User',
      targetUserId,
      `Set active status to ${isActive}`,
    );
    return updated;
  }

  listPendingKycDrivers() {
    return this.driversService
      .listAllDrivers()
      .filter((d) => d.kycStatus !== VerificationStatus.VERIFIED);
  }

  reviewDriverKyc(
    actorId: string,
    driverIdOrUserId: string,
    status: VerificationStatus,
    note?: string,
  ) {
    const profile = this.driversService.reviewKyc(driverIdOrUserId, actorId, { status, note });
    this.recordAudit(
      actorId,
      'DRIVER_KYC_REVIEWED',
      'DriverProfile',
      profile.id,
      `Updated KYC status to ${status}${note ? `: ${note}` : ''}`,
    );
    return profile;
  }

  openFraudCase(
    actorId: string,
    input: {
      targetUserId: string;
      reason: string;
      severity: FraudCaseRecord['severity'];
    },
  ): FraudCaseRecord {
    const rec: FraudCaseRecord = {
      id: `frd_${randomUUID()}`,
      targetUserId: input.targetUserId,
      reason: input.reason,
      severity: input.severity,
      status: 'OPEN',
      openedBy: actorId,
      createdAtIso: new Date().toISOString(),
    };
    this.fraudCases.unshift(rec);
    this.recordAudit(
      actorId,
      'FRAUD_CASE_OPENED',
      'User',
      input.targetUserId,
      `${input.severity}: ${input.reason}`,
    );
    return rec;
  }

  listFraudCases() {
    return [...this.fraudCases];
  }

  listFeatureFlags() {
    return [...this.flags.values()];
  }

  upsertFeatureFlag(
    actorId: string,
    key: string,
    input: { enabled: boolean; rolloutPct?: number; description?: string },
  ): FeatureFlagRecord {
    const prev = this.flags.get(key);
    const updated: FeatureFlagRecord = {
      key,
      description: input.description ?? prev?.description ?? `Feature flag ${key}`,
      enabled: input.enabled,
      rolloutPct: input.rolloutPct ?? prev?.rolloutPct ?? 100,
      updatedBy: actorId,
      updatedAtIso: new Date().toISOString(),
    };
    this.flags.set(key, updated);
    this.recordAudit(
      actorId,
      'FEATURE_FLAG_UPDATED',
      'FeatureFlag',
      key,
      `enabled=${updated.enabled}, rolloutPct=${updated.rolloutPct}`,
    );
    return updated;
  }

  listSystemConfig() {
    return {
      entries: [...this.sysConfig.values()],
      dbConnected: this.prisma.isConnected(),
    };
  }

  upsertSystemConfig(actorId: string, key: string, value: string, category = 'GENERAL') {
    const entry: SystemConfigEntry = {
      key,
      value,
      category,
      updatedBy: actorId,
      updatedAtIso: new Date().toISOString(),
    };
    this.sysConfig.set(key, entry);
    this.recordAudit(
      actorId,
      'SYSTEM_CONFIG_UPDATED',
      'SystemConfiguration',
      key,
      `value=${value}`,
    );
    return entry;
  }

  listAuditLogs(actionFilter?: string) {
    if (!actionFilter) return [...this.auditLogs];
    return this.auditLogs.filter((l) => l.action === actionFilter);
  }

  exportAuditCsv(actionFilter?: string): string {
    const rows = this.listAuditLogs(actionFilter).map((l) => ({
      id: l.id,
      actorId: l.actorId,
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      summary: l.summary,
      createdAtIso: l.createdAtIso,
    }));
    return toCsv(rows, [
      'id',
      'actorId',
      'action',
      'entityType',
      'entityId',
      'summary',
      'createdAtIso',
    ]);
  }
}
