import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../common/prisma.service';

export interface PassengerPreferencesDto {
  preferEv: boolean;
  nightGuardEnabled: boolean;
  preferredPaymentMethod: string;
  pushNotifications: boolean;
  smsNotifications: boolean;
  emailNotifications: boolean;
  shareTelemetryOptIn: boolean;
  marketingConsent: boolean;
}

export interface EmergencyContactItem {
  id: string;
  name: string;
  phone: string;
  relation: string;
  notifyNightGuard: boolean;
}

export interface SavedAddressItem {
  id: string;
  label: 'HOME' | 'WORK' | 'FAVOURITE';
  title: string;
  address: string;
  lat: number;
  lng: number;
}

const DEFAULT_PREFS: PassengerPreferencesDto = {
  preferEv: true,
  nightGuardEnabled: true,
  preferredPaymentMethod: 'WALLET',
  pushNotifications: true,
  smsNotifications: true,
  emailNotifications: true,
  shareTelemetryOptIn: true,
  marketingConsent: false,
};

@Injectable()
export class PassengersService {
  private readonly memPrefs = new Map<string, PassengerPreferencesDto>();
  private readonly memContacts = new Map<string, EmergencyContactItem[]>();
  private readonly memAddresses = new Map<string, SavedAddressItem[]>();

  constructor(private readonly prisma: PrismaService) {}

  async getPreferences(userId: string): Promise<PassengerPreferencesDto> {
    if (this.prisma.isConnected()) {
      const p = await this.prisma.passengerProfile.upsert({
        where: { userId },
        update: {},
        create: { userId },
      });
      return {
        preferEv: p.preferEv,
        nightGuardEnabled: p.nightGuardEnabled,
        preferredPaymentMethod: p.preferredPaymentMethod,
        pushNotifications: p.pushNotifications,
        smsNotifications: p.smsNotifications,
        emailNotifications: p.emailNotifications,
        shareTelemetryOptIn: p.shareTelemetryOptIn,
        marketingConsent: p.marketingConsent,
      };
    }
    return this.memPrefs.get(userId) ?? { ...DEFAULT_PREFS };
  }

  async updatePreferences(
    userId: string,
    patch: Partial<PassengerPreferencesDto>,
  ): Promise<PassengerPreferencesDto> {
    if (this.prisma.isConnected()) {
      const updated = await this.prisma.passengerProfile.upsert({
        where: { userId },
        update: patch,
        create: { userId, ...patch },
      });
      return {
        preferEv: updated.preferEv,
        nightGuardEnabled: updated.nightGuardEnabled,
        preferredPaymentMethod: updated.preferredPaymentMethod,
        pushNotifications: updated.pushNotifications,
        smsNotifications: updated.smsNotifications,
        emailNotifications: updated.emailNotifications,
        shareTelemetryOptIn: updated.shareTelemetryOptIn,
        marketingConsent: updated.marketingConsent,
      };
    }
    const next = { ...(await this.getPreferences(userId)), ...patch };
    this.memPrefs.set(userId, next);
    return next;
  }

  async listEmergencyContacts(userId: string): Promise<EmergencyContactItem[]> {
    if (this.prisma.isConnected()) {
      return this.prisma.emergencyContact.findMany({ where: { userId } });
    }
    return this.memContacts.get(userId) ?? [];
  }

  async addEmergencyContact(
    userId: string,
    input: Omit<EmergencyContactItem, 'id'>,
  ): Promise<EmergencyContactItem> {
    if (this.prisma.isConnected()) {
      return this.prisma.emergencyContact.create({ data: { userId, ...input } });
    }
    const item: EmergencyContactItem = { id: `ec_${randomUUID()}`, ...input };
    const existing = this.memContacts.get(userId) ?? [];
    this.memContacts.set(userId, [...existing, item]);
    return item;
  }

  async removeEmergencyContact(userId: string, contactId: string): Promise<{ deleted: true }> {
    if (this.prisma.isConnected()) {
      await this.prisma.emergencyContact.deleteMany({ where: { id: contactId, userId } });
      return { deleted: true };
    }
    const existing = this.memContacts.get(userId) ?? [];
    this.memContacts.set(
      userId,
      existing.filter((c) => c.id !== contactId),
    );
    return { deleted: true };
  }

  async listSavedAddresses(userId: string): Promise<SavedAddressItem[]> {
    if (this.prisma.isConnected()) {
      const rows = await this.prisma.savedAddress.findMany({ where: { userId } });
      return rows.map((r) => ({
        id: r.id,
        label: r.label as SavedAddressItem['label'],
        title: r.title,
        address: r.address,
        lat: r.lat,
        lng: r.lng,
      }));
    }
    return this.memAddresses.get(userId) ?? [];
  }

  async addSavedAddress(
    userId: string,
    input: Omit<SavedAddressItem, 'id'>,
  ): Promise<SavedAddressItem> {
    if (this.prisma.isConnected()) {
      const created = await this.prisma.savedAddress.create({
        data: { userId, ...input },
      });
      return {
        id: created.id,
        label: created.label as SavedAddressItem['label'],
        title: created.title,
        address: created.address,
        lat: created.lat,
        lng: created.lng,
      };
    }
    const item: SavedAddressItem = { id: `addr_${randomUUID()}`, ...input };
    const existing = this.memAddresses.get(userId) ?? [];
    this.memAddresses.set(userId, [...existing, item]);
    return item;
  }

  async removeSavedAddress(userId: string, addressId: string): Promise<{ deleted: true }> {
    if (this.prisma.isConnected()) {
      await this.prisma.savedAddress.deleteMany({ where: { id: addressId, userId } });
      return { deleted: true };
    }
    const existing = this.memAddresses.get(userId) ?? [];
    this.memAddresses.set(
      userId,
      existing.filter((a) => a.id !== addressId),
    );
    return { deleted: true };
  }
}
