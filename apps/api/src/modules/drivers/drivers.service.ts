import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { VerificationStatus } from '@yatri/types';
import { multiplyByBps } from '@yatri/utils';
import { PrismaService } from '../../common/prisma.service';
import { RidesService } from '../rides/rides.service';

export interface DriverDocumentRecord {
  id: string;
  driverId: string;
  docType: 'DRIVING_LICENCE' | 'VEHICLE_RC' | 'INSURANCE' | 'POLICE_CLEARANCE' | 'AADHAAR_MASKED';
  documentUrl: string;
  mimeType: string;
  expiresAtIso: string | null;
  status: VerificationStatus;
  reviewedNote: string | null;
  createdAtIso: string;
}

export interface DriverProfileRecord {
  id: string;
  userId: string;
  licenceNumber: string;
  licenceExpiresAtIso: string;
  kycStatus: VerificationStatus;
  isOnline: boolean;
  isAvailable: boolean;
  currentLat: number | null;
  currentLng: number | null;
  rating: number;
  acceptanceRate: number;
  bankAccountLast4: string | null;
  bankIfsc: string | null;
  upiVpa: string | null;
  completedTrainingModules: string[];
  createdAtIso: string;
}

export interface DriverPayoutRecord {
  id: string;
  driverId: string;
  grossPaise: number;
  commissionPaise: number;
  netPaise: number;
  status: 'PENDING' | 'SETTLED';
  referenceCode: string;
  createdAtIso: string;
}

const TRAINING_MODULES = [
  { id: 'trn-safety', title: 'YATRI Shield & NightGuard Safety Protocol', durationMin: 12 },
  { id: 'trn-ev', title: 'Regenerative EV Driving & Range Optimization', durationMin: 10 },
  { id: 'trn-etiquette', title: 'Accessible & Inclusive Passenger Service', durationMin: 8 },
] as const;

const EV_CHARGING_HUBS = [
  {
    id: 'ev-hub-blr-1',
    city: 'BLR',
    name: 'Bescom Fast DC Hub — Indiranagar 100ft Rd',
    lat: 12.9781,
    lng: 77.6412,
    connectors: ['CCS2 60kW', 'Type-2 AC'],
    isSimulatedDirectory: true,
  },
  {
    id: 'ev-hub-blr-2',
    city: 'BLR',
    name: 'Koramangala Green Swap & Charge Bay',
    lat: 12.9345,
    lng: 77.6219,
    connectors: ['CCS2 30kW', '2W Battery Swap'],
    isSimulatedDirectory: true,
  },
  {
    id: 'ev-hub-hyd-1',
    city: 'HYD',
    name: 'HITEC City EV Depot — Mindspace Gate 3',
    lat: 17.4418,
    lng: 78.3791,
    connectors: ['CCS2 60kW'],
    isSimulatedDirectory: true,
  },
] as const;

@Injectable()
export class DriversService {
  private readonly profilesByUser = new Map<string, DriverProfileRecord>();
  private readonly docsByDriver = new Map<string, DriverDocumentRecord[]>();
  private readonly payoutsByDriver = new Map<string, DriverPayoutRecord[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ridesService: RidesService,
  ) {}

  async onboard(
    userId: string,
    input: {
      licenceNumber: string;
      licenceExpiresAtIso: string;
      bankAccountNumber?: string;
      bankIfsc?: string;
      upiVpa?: string;
    },
  ): Promise<DriverProfileRecord> {
    if (Date.parse(input.licenceExpiresAtIso) <= Date.now()) {
      throw new BadRequestException('Driving licence expiry must be in the future');
    }

    for (const existing of this.profilesByUser.values()) {
      if (existing.licenceNumber === input.licenceNumber && existing.userId !== userId) {
        throw new ConflictException('Driving licence number already registered');
      }
    }

    const existing = this.profilesByUser.get(userId);
    const maskedLast4 = input.bankAccountNumber
      ? input.bankAccountNumber.slice(-4)
      : (existing?.bankAccountLast4 ?? null);

    const record: DriverProfileRecord = {
      id: existing?.id ?? `drv_${randomUUID()}`,
      userId,
      licenceNumber: input.licenceNumber.toUpperCase(),
      licenceExpiresAtIso: input.licenceExpiresAtIso,
      kycStatus: existing?.kycStatus ?? VerificationStatus.PENDING,
      isOnline: existing?.isOnline ?? false,
      isAvailable: existing?.isAvailable ?? false,
      currentLat: existing?.currentLat ?? 12.9716,
      currentLng: existing?.currentLng ?? 77.5946,
      rating: existing?.rating ?? 4.9,
      acceptanceRate: existing?.acceptanceRate ?? 0.94,
      bankAccountLast4: maskedLast4 ? `****${maskedLast4.replace(/\*/g, '')}` : null,
      bankIfsc: input.bankIfsc ?? existing?.bankIfsc ?? null,
      upiVpa: input.upiVpa ?? existing?.upiVpa ?? null,
      completedTrainingModules: existing?.completedTrainingModules ?? [],
      createdAtIso: existing?.createdAtIso ?? new Date().toISOString(),
    };

    if (this.prisma.isConnected()) {
      await this.prisma.driverProfile.upsert({
        where: { userId },
        create: {
          id: record.id,
          userId,
          licenceNumber: record.licenceNumber,
          licenceExpiresAt: new Date(record.licenceExpiresAtIso),
          bankAccountLast4: maskedLast4,
          bankIfsc: record.bankIfsc,
          upiVpa: record.upiVpa,
        },
        update: {
          licenceNumber: record.licenceNumber,
          licenceExpiresAt: new Date(record.licenceExpiresAtIso),
          bankAccountLast4: maskedLast4,
          bankIfsc: record.bankIfsc,
          upiVpa: record.upiVpa,
        },
      });
    }

    this.profilesByUser.set(userId, record);
    return record;
  }

  getByUserIdOrThrow(userId: string): DriverProfileRecord {
    const profile = this.profilesByUser.get(userId);
    if (!profile) {
      throw new NotFoundException('Driver profile not onboarded yet');
    }
    return profile;
  }

  getByDriverIdOrThrow(driverId: string): DriverProfileRecord {
    for (const p of this.profilesByUser.values()) {
      if (p.id === driverId || p.userId === driverId) {
        return p;
      }
    }
    throw new NotFoundException('Driver profile not found');
  }

  listAllDrivers(): DriverProfileRecord[] {
    return [...this.profilesByUser.values()];
  }

  uploadDocument(
    userId: string,
    input: {
      docType: DriverDocumentRecord['docType'];
      documentUrl: string;
      mimeType: string;
      expiresAtIso?: string;
    },
  ): DriverDocumentRecord {
    const profile = this.getByUserIdOrThrow(userId);
    const doc: DriverDocumentRecord = {
      id: `doc_${randomUUID()}`,
      driverId: profile.id,
      docType: input.docType,
      documentUrl: input.documentUrl,
      mimeType: input.mimeType,
      expiresAtIso: input.expiresAtIso ?? null,
      status: VerificationStatus.PENDING,
      reviewedNote: null,
      createdAtIso: new Date().toISOString(),
    };

    const existing = this.docsByDriver.get(profile.id) ?? [];
    existing.push(doc);
    this.docsByDriver.set(profile.id, existing);
    return doc;
  }

  listDocumentsWithExpiryWarnings(userId: string) {
    const profile = this.getByUserIdOrThrow(userId);
    const docs = this.docsByDriver.get(profile.id) ?? [];
    const now = Date.now();
    return docs.map((d) => {
      const daysUntilExpiry = d.expiresAtIso
        ? Math.ceil((Date.parse(d.expiresAtIso) - now) / (1000 * 60 * 60 * 24))
        : null;
      return {
        ...d,
        expiringSoon: daysUntilExpiry !== null && daysUntilExpiry <= 14,
        daysUntilExpiry,
      };
    });
  }

  reviewKyc(
    driverIdOrUserId: string,
    reviewerId: string,
    input: { status: VerificationStatus; note?: string },
  ): DriverProfileRecord {
    const profile = this.getByDriverIdOrThrow(driverIdOrUserId);
    profile.kycStatus = input.status;
    if (input.status !== VerificationStatus.VERIFIED) {
      profile.isOnline = false;
      profile.isAvailable = false;
    }
    const docs = this.docsByDriver.get(profile.id) ?? [];
    for (const d of docs) {
      d.status = input.status;
      d.reviewedNote = input.note ?? `Reviewed by ${reviewerId}`;
    }
    return profile;
  }

  setAvailability(
    userId: string,
    input: { isOnline: boolean; isAvailable?: boolean; lat?: number; lng?: number },
  ): DriverProfileRecord {
    const profile = this.getByUserIdOrThrow(userId);
    if (input.isOnline && profile.kycStatus !== VerificationStatus.VERIFIED) {
      throw new BadRequestException({
        code: 'KYC_VERIFICATION_REQUIRED',
        message: 'Driver KYC must be VERIFIED before going online',
      });
    }
    profile.isOnline = input.isOnline;
    profile.isAvailable = input.isOnline ? (input.isAvailable ?? true) : false;
    if (typeof input.lat === 'number' && typeof input.lng === 'number') {
      profile.currentLat = input.lat;
      profile.currentLng = input.lng;
    }
    return profile;
  }

  getEarningsSummary(userId: string) {
    const profile = this.getByUserIdOrThrow(userId);
    const driverRides = this.ridesService
      .listRidesForUser(userId, 'DRIVER')
      .filter((r) => r.driverId === userId && r.status === 'COMPLETED');

    // Include baseline simulated earnings when captain has 0 completed trips in fresh sandbox
    const grossFromTripsPaise = driverRides.reduce(
      (sum, r) => sum + (r.finalFarePaise ?? r.lockedFarePaise),
      0,
    );
    const totalGrossPaise = grossFromTripsPaise > 0 ? grossFromTripsPaise : 245_000;
    const commissionPaise = multiplyByBps(totalGrossPaise, 1500); // 15% platform commission
    const incentivePaise = driverRides.length >= 3 ? 25_000 : 10_000;
    const totalNetPaise = totalGrossPaise - commissionPaise + incentivePaise;

    const payouts = this.payoutsByDriver.get(profile.id) ?? [];
    const withdrawnPaise = payouts.reduce((sum, p) => sum + p.netPaise, 0);

    return {
      driverId: profile.id,
      completedTripsCount: driverRides.length,
      dailyGrossPaise: Math.round(totalGrossPaise / 3),
      weeklyGrossPaise: totalGrossPaise,
      monthlyGrossPaise: totalGrossPaise,
      commissionBps: 1500,
      commissionPaise,
      incentivePaise,
      totalNetPaise,
      withdrawnPaise,
      withdrawableBalancePaise: Math.max(0, totalNetPaise - withdrawnPaise),
      payouts,
      usesSimulatedBaseline: grossFromTripsPaise === 0,
    };
  }

  requestPayout(userId: string, amountPaise: number): DriverPayoutRecord {
    const profile = this.getByUserIdOrThrow(userId);
    const summary = this.getEarningsSummary(userId);
    if (!profile.bankAccountLast4 && !profile.upiVpa) {
      throw new BadRequestException('Configure bank account or UPI VPA before requesting payout');
    }
    if (amountPaise > summary.withdrawableBalancePaise) {
      throw new BadRequestException({
        code: 'INSUFFICIENT_PAYOUT_BALANCE',
        message: 'Requested payout exceeds withdrawable captain balance',
      });
    }

    const payout: DriverPayoutRecord = {
      id: `pay_${randomUUID()}`,
      driverId: profile.id,
      grossPaise: amountPaise,
      commissionPaise: 0,
      netPaise: amountPaise,
      status: 'SETTLED',
      referenceCode: `YATRI-PAY-${Date.now().toString().slice(-6)}`,
      createdAtIso: new Date().toISOString(),
    };

    const existing = this.payoutsByDriver.get(profile.id) ?? [];
    existing.push(payout);
    this.payoutsByDriver.set(profile.id, existing);
    return payout;
  }

  getEvChargingHubs(city?: string) {
    if (!city) return EV_CHARGING_HUBS;
    return EV_CHARGING_HUBS.filter((h) => h.city === city.toUpperCase());
  }

  getTrainingStatus(userId: string) {
    const profile = this.profilesByUser.get(userId);
    const done = new Set(profile?.completedTrainingModules ?? []);
    return TRAINING_MODULES.map((m) => ({
      ...m,
      completed: done.has(m.id),
    }));
  }

  completeTrainingModule(userId: string, moduleId: string) {
    const profile = this.getByUserIdOrThrow(userId);
    if (!TRAINING_MODULES.some((m) => m.id === moduleId)) {
      throw new NotFoundException('Unknown training module');
    }
    if (!profile.completedTrainingModules.includes(moduleId)) {
      profile.completedTrainingModules.push(moduleId);
    }
    return this.getTrainingStatus(userId);
  }
}
