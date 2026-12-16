import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { VEHICLE_CATEGORIES } from '@yatri/config';
import { UserRole, type VehicleCategoryCode } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';

export interface VehicleRecord {
  id: string;
  registrationNumber: string;
  category: VehicleCategoryCode;
  driverUserId: string | null;
  fleetId: string | null;
  make: string;
  model: string;
  year: number;
  color: string;
  capacity: number;
  isEv: boolean;
  supportsPool: boolean;
  isActive: boolean;
  insuranceExpiresAtIso: string;
  createdAtIso: string;
}

@Injectable()
export class VehiclesService {
  private readonly vehicles = new Map<string, VehicleRecord>();

  constructor(private readonly prisma: PrismaService) {}

  async createVehicle(
    ownerUserId: string,
    input: {
      registrationNumber: string;
      category: VehicleCategoryCode;
      make: string;
      model: string;
      year: number;
      color: string;
      capacity: number;
      isEv: boolean;
      supportsPool: boolean;
      insuranceExpiresAtIso: string;
      fleetId?: string;
    },
  ): Promise<VehicleRecord> {
    const normalizedReg = input.registrationNumber.trim().toUpperCase();
    for (const v of this.vehicles.values()) {
      if (v.registrationNumber === normalizedReg) {
        throw new ConflictException(`Vehicle ${normalizedReg} is already registered`);
      }
    }

    const catCfg = VEHICLE_CATEGORIES[input.category];
    if (input.capacity < 1 || input.capacity > catCfg.capacity + 2) {
      throw new BadRequestException(
        `Capacity ${input.capacity} exceeds supported range for ${catCfg.name}`,
      );
    }

    const record: VehicleRecord = {
      id: `veh_${randomUUID()}`,
      registrationNumber: normalizedReg,
      category: input.category,
      driverUserId: input.fleetId ? null : ownerUserId,
      fleetId: input.fleetId ?? null,
      make: input.make,
      model: input.model,
      year: input.year,
      color: input.color,
      capacity: input.capacity,
      isEv: input.isEv || input.category === 'EV',
      supportsPool: input.supportsPool || input.category === 'POOL',
      isActive: true,
      insuranceExpiresAtIso: input.insuranceExpiresAtIso,
      createdAtIso: new Date().toISOString(),
    };

    if (this.prisma.isConnected()) {
      await this.prisma.vehicle.create({
        data: {
          id: record.id,
          registrationNumber: record.registrationNumber,
          categoryCode: record.category,
          fleetId: record.fleetId,
          make: record.make,
          model: record.model,
          year: record.year,
          color: record.color,
          capacity: record.capacity,
          isEv: record.isEv,
          supportsPool: record.supportsPool,
          insuranceExpiresAt: new Date(record.insuranceExpiresAtIso),
        },
      });
    }

    this.vehicles.set(record.id, record);
    return record;
  }

  listVehicles(callerId: string, callerRole: UserRole): VehicleRecord[] {
    const all = [...this.vehicles.values()];
    if (callerRole === UserRole.ADMIN) {
      return all;
    }
    return all.filter((v) => v.driverUserId === callerId || v.fleetId !== null);
  }

  getVehicleOrThrow(id: string): VehicleRecord {
    const found = this.vehicles.get(id);
    if (!found) {
      throw new NotFoundException('Vehicle not found');
    }
    return found;
  }

  assignToDriver(vehicleId: string, driverUserId: string): VehicleRecord {
    const vehicle = this.getVehicleOrThrow(vehicleId);
    vehicle.driverUserId = driverUserId;
    return vehicle;
  }

  setActiveStatus(vehicleId: string, isActive: boolean): VehicleRecord {
    const vehicle = this.getVehicleOrThrow(vehicleId);
    vehicle.isActive = isActive;
    return vehicle;
  }

  listByFleet(fleetId: string): VehicleRecord[] {
    return [...this.vehicles.values()].filter((v) => v.fleetId === fleetId);
  }
}
