import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { calculateFareBreakdown } from '@yatri/pricing';
import { estimateTravelDurationMinutes, haversineDistanceKm } from '@yatri/geospatial';
import { type GeoPoint, ParcelSize, VehicleCategoryCode } from '@yatri/types';
import { generateNumericOtp, verifyOtpConstantTime } from '@yatri/utils';
import { PrismaService } from '../../common/prisma.service';

export interface ParcelDeliveryRecord {
  id: string;
  senderId: string;
  senderName: string;
  senderPhone: string;
  receiverName: string;
  receiverPhone: string;
  pickup: GeoPoint;
  dropoff: GeoPoint;
  size: ParcelSize;
  weightKg: number;
  instructions: string | null;
  farePaise: number;
  pickupOtp: string;
  deliveryOtp: string;
  status: 'BOOKED' | 'DRIVER_ASSIGNED' | 'PICKED_UP' | 'DELIVERED' | 'CANCELLED';
  proofNote: string | null;
  createdAtIso: string;
  pickedUpAtIso: string | null;
  deliveredAtIso: string | null;
}

const PROHIBITED_ITEMS_POLICY = [
  'Flammable liquids, pressurized gases, explosives, or hazardous chemicals',
  'Illegal narcotics, weapons, ammunition, or restricted items under Indian law',
  'High-value currency, bullion, fragile unsealed liquids, or live animals',
  'Parcels exceeding 15 kg total weight or oversized dimensions',
] as const;

@Injectable()
export class ParcelsService {
  private readonly parcels = new Map<string, ParcelDeliveryRecord>();

  constructor(private readonly prisma: PrismaService) {}

  getPolicy() {
    return {
      maxWeightKg: 15,
      prohibitedItems: PROHIBITED_ITEMS_POLICY,
      verificationRules:
        'Dual 4-digit OTP required: pickup OTP at origin & delivery OTP at recipient.',
    };
  }

  bookParcel(
    senderId: string,
    input: {
      senderName: string;
      senderPhone: string;
      receiverName: string;
      receiverPhone: string;
      pickup: GeoPoint;
      dropoff: GeoPoint;
      size: ParcelSize;
      weightKg: number;
      instructions?: string;
      confirmedNoProhibitedItems: true;
    },
  ): ParcelDeliveryRecord {
    const distKm = Math.max(1.0, haversineDistanceKm(input.pickup, input.dropoff));
    const durMin = estimateTravelDurationMinutes(distKm);
    const baseFare = calculateFareBreakdown({
      category: VehicleCategoryCode.EXPRESS,
      distanceKm: distKm,
      durationMinutes: durMin,
    }).totalPaise;

    const sizeSurcharge =
      input.size === ParcelSize.LARGE ? 4000 : input.size === ParcelSize.MEDIUM ? 2000 : 0;
    const weightSurcharge = Math.round(Math.max(0, input.weightKg - 2) * 800);
    const farePaise = baseFare + sizeSurcharge + weightSurcharge;

    const record: ParcelDeliveryRecord = {
      id: `pkg_${randomUUID()}`,
      senderId,
      senderName: input.senderName,
      senderPhone: input.senderPhone,
      receiverName: input.receiverName,
      receiverPhone: input.receiverPhone,
      pickup: input.pickup,
      dropoff: input.dropoff,
      size: input.size,
      weightKg: input.weightKg,
      instructions: input.instructions ?? null,
      farePaise,
      pickupOtp: generateNumericOtp(4),
      deliveryOtp: generateNumericOtp(4),
      status: 'BOOKED',
      proofNote: null,
      createdAtIso: new Date().toISOString(),
      pickedUpAtIso: null,
      deliveredAtIso: null,
    };

    this.parcels.set(record.id, record);
    return record;
  }

  listMine(userId: string): ParcelDeliveryRecord[] {
    return [...this.parcels.values()].filter((p) => p.senderId === userId);
  }

  getOrThrow(id: string): ParcelDeliveryRecord {
    const found = this.parcels.get(id);
    if (!found) {
      throw new NotFoundException('Parcel booking not found');
    }
    return found;
  }

  confirmPickup(id: string, pickupOtp: string): ParcelDeliveryRecord {
    const pkg = this.getOrThrow(id);
    if (!verifyOtpConstantTime(pkg.pickupOtp, pickupOtp)) {
      throw new BadRequestException('Invalid Express pickup OTP');
    }
    pkg.status = 'PICKED_UP';
    pkg.pickedUpAtIso = new Date().toISOString();
    return pkg;
  }

  confirmDelivery(id: string, deliveryOtp: string, proofNote: string): ParcelDeliveryRecord {
    const pkg = this.getOrThrow(id);
    if (pkg.status !== 'PICKED_UP') {
      throw new BadRequestException('Parcel must be picked up before delivery confirmation');
    }
    if (!verifyOtpConstantTime(pkg.deliveryOtp, deliveryOtp)) {
      throw new BadRequestException('Invalid Express delivery OTP');
    }
    pkg.status = 'DELIVERED';
    pkg.proofNote = proofNote;
    pkg.deliveredAtIso = new Date().toISOString();
    return {
      ...pkg,
      proofNote: `${proofNote} (dbConnected=${this.prisma.isConnected()})`,
    };
  }
}
