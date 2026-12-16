import { randomBytes, randomUUID } from 'node:crypto';
import { GoneException, Injectable, NotFoundException } from '@nestjs/common';
import { IncidentSeverity, SafetyAlertType, UserRole } from '@yatri/types';
import { addSecondsIso, isIsoExpired, isWithinNightGuardWindow } from '@yatri/utils';
import { PrismaService } from '../../common/prisma.service';
import { LocationsService } from '../locations/locations.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RidesService } from '../rides/rides.service';

export interface SafetyIncidentRecord {
  id: string;
  rideId: string;
  reporterId: string;
  alertType: SafetyAlertType;
  severity: IncidentSeverity;
  description: string;
  lat: number | null;
  lng: number | null;
  isSimulatedDispatch: true;
  disclaimer: string;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  createdAtIso: string;
}

export interface TripShareRecord {
  token: string;
  rideId: string;
  ownerUserId: string;
  recipientLabel: string;
  expiresAtIso: string;
  revokedAtIso: string | null;
  createdAtIso: string;
}

const SIMULATED_SAFETY_NOTICE =
  'Simulated YATRI Shield safety alert dispatch — no direct public emergency (112/911) service connection is active.';

@Injectable()
export class SafetyService {
  private readonly incidents = new Map<string, SafetyIncidentRecord>();
  private readonly tripShares = new Map<string, TripShareRecord>();
  private readonly checkIns = new Map<string, Array<{ status: string; createdAtIso: string }>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ridesService: RidesService,
    private readonly notificationsService: NotificationsService,
    private readonly locationsService: LocationsService,
  ) {}

  async reportIncident(
    reporterId: string,
    reporterRole: UserRole,
    input: {
      rideId: string;
      alertType: SafetyAlertType;
      severity: IncidentSeverity;
      description: string;
      lat?: number;
      lng?: number;
    },
  ): Promise<SafetyIncidentRecord> {
    const ride = this.ridesService.getRideOrThrow(input.rideId, reporterId, reporterRole);
    const incident: SafetyIncidentRecord = {
      id: `inc_${randomUUID()}`,
      rideId: ride.id,
      reporterId,
      alertType: input.alertType,
      severity: input.severity,
      description: input.description,
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      isSimulatedDispatch: true,
      disclaimer: SIMULATED_SAFETY_NOTICE,
      status: 'OPEN',
      createdAtIso: new Date().toISOString(),
    };

    if (this.prisma.isConnected()) {
      await this.prisma.safetyIncident.create({
        data: {
          id: incident.id,
          rideId: incident.rideId,
          reportedByUserId: incident.reporterId,
          alertType: incident.alertType,
          severity: incident.severity,
          description: incident.description,
          isSimulatedDispatch: true,
        },
      });
    }

    this.incidents.set(incident.id, incident);

    await this.notificationsService.send({
      userId: reporterId,
      channel: 'IN_APP',
      category: 'SAFETY_ALERT',
      title: `YATRI Shield ${input.alertType} Alert Logged`,
      body: `${incident.disclaimer} Ref: ${incident.id}`,
      deduplicationKey: `shield_${incident.id}`,
    });

    return incident;
  }

  listIncidents(callerId: string, callerRole: UserRole): SafetyIncidentRecord[] {
    const all = [...this.incidents.values()];
    if (callerRole === UserRole.ADMIN || callerRole === UserRole.SUPPORT_AGENT) {
      return all;
    }
    return all.filter((i) => i.reporterId === callerId);
  }

  async createTripShare(
    ownerId: string,
    ownerRole: UserRole,
    input: { rideId: string; ttlMinutes: number; recipientLabel: string },
  ): Promise<TripShareRecord> {
    const ride = this.ridesService.getRideOrThrow(input.rideId, ownerId, ownerRole);
    const now = new Date();
    const token = randomBytes(16).toString('hex');
    const share: TripShareRecord = {
      token,
      rideId: ride.id,
      ownerUserId: ownerId,
      recipientLabel: input.recipientLabel,
      expiresAtIso: addSecondsIso(now, input.ttlMinutes * 60),
      revokedAtIso: null,
      createdAtIso: now.toISOString(),
    };
    this.tripShares.set(token, share);
    return share;
  }

  getPublicShareView(token: string, now = new Date()) {
    const share = this.tripShares.get(token);
    if (!share) {
      throw new NotFoundException('Trip sharing link not found');
    }
    if (share.revokedAtIso) {
      throw new GoneException({
        code: 'TRIP_SHARE_REVOKED',
        message: 'Trip sharing link has been revoked by the passenger',
      });
    }
    if (isIsoExpired(share.expiresAtIso, now)) {
      throw new GoneException({
        code: 'TRIP_SHARE_EXPIRED',
        message: 'Trip sharing link has expired',
      });
    }

    const ride = this.ridesService.getRideOrThrow(share.rideId);
    // Privacy-preserving public projection: omits phone numbers & full home street details
    return {
      rideId: ride.id,
      status: ride.status,
      category: ride.category,
      recipientLabel: share.recipientLabel,
      pickupCoords: { lat: ride.pickup.lat, lng: ride.pickup.lng },
      destinationCoords: { lat: ride.destination.lat, lng: ride.destination.lng },
      estimatedDurationMin: ride.estimatedDurationMin,
      driverAssigned: Boolean(ride.driverId),
      expiresAtIso: share.expiresAtIso,
      isSimulatedSafetyService: true,
    };
  }

  revokeTripShare(token: string, callerId: string): TripShareRecord {
    const share = this.tripShares.get(token);
    if (!share || share.ownerUserId !== callerId) {
      throw new NotFoundException('Trip share token not found');
    }
    share.revokedAtIso = new Date().toISOString();
    return share;
  }

  async recordNightGuardCheckIn(
    userId: string,
    role: UserRole,
    input: { rideId: string; status: 'SAFE' | 'NEED_SUPPORT'; note?: string },
  ) {
    const ride = this.ridesService.getRideOrThrow(input.rideId, userId, role);
    const entry = { status: input.status, createdAtIso: new Date().toISOString() };
    const existing = this.checkIns.get(ride.id) ?? [];
    existing.push(entry);
    this.checkIns.set(ride.id, existing);

    let escalationIncident: SafetyIncidentRecord | null = null;
    if (input.status === 'NEED_SUPPORT') {
      escalationIncident = await this.reportIncident(userId, role, {
        rideId: ride.id,
        alertType: SafetyAlertType.NIGHTGUARD_MISSED_CHECKIN,
        severity: IncidentSeverity.HIGH,
        description: input.note ?? 'Passenger requested NightGuard support check-in',
      });
    }

    return {
      rideId: ride.id,
      nightGuardWindowActiveNow: isWithinNightGuardWindow(new Date()),
      checkInsCount: existing.length,
      latestCheckIn: entry,
      escalationIncident,
      nonDiscriminatoryPolicy:
        'YATRI NightGuard features apply identically regardless of rider or captain demographics.',
    };
  }

  getWellLitHubs(lat: number, lng: number) {
    return this.locationsService.getWellLitHubs(lat, lng);
  }
}
