import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@yatri/types';
import { toCsv } from '@yatri/utils';
import { PrismaService } from '../../common/prisma.service';
import { VehiclesService } from '../vehicles/vehicles.service';

export interface FleetRecord {
  id: string;
  ownerUserId: string;
  name: string;
  cityCode: string;
  registrationCode: string;
  memberDriverIds: string[];
  createdAtIso: string;
}

export interface MaintenanceScheduleRecord {
  id: string;
  fleetId: string;
  vehicleId: string;
  serviceType: string;
  costPaise: number;
  scheduledDateIso: string;
  status: 'SCHEDULED' | 'COMPLETED';
  notes: string | null;
}

export interface FleetFuelExpenseRecord {
  id: string;
  fleetId: string;
  vehicleId: string;
  energyType: 'PETROL' | 'DIESEL' | 'CNG' | 'EV_CHARGING';
  units: number;
  costPaise: number;
  vendorName: string;
  recordedAtIso: string;
}

@Injectable()
export class FleetsService {
  private readonly fleets = new Map<string, FleetRecord>();
  private readonly maintenance = new Map<string, MaintenanceScheduleRecord[]>();
  private readonly expenses = new Map<string, FleetFuelExpenseRecord[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly vehiclesService: VehiclesService,
  ) {}

  async createFleet(
    ownerUserId: string,
    input: { name: string; cityCode: string; registrationCode: string },
  ): Promise<FleetRecord> {
    const code = input.registrationCode.trim().toUpperCase();
    for (const f of this.fleets.values()) {
      if (f.registrationCode === code) {
        throw new ConflictException(`Fleet registration code ${code} already exists`);
      }
    }

    const fleet: FleetRecord = {
      id: `flt_${randomUUID()}`,
      ownerUserId,
      name: input.name,
      cityCode: input.cityCode,
      registrationCode: code,
      memberDriverIds: [],
      createdAtIso: new Date().toISOString(),
    };

    if (this.prisma.isConnected()) {
      await this.prisma.fleet.create({
        data: {
          id: fleet.id,
          organizationName: fleet.name,
          registrationCode: fleet.registrationCode,
          managerId: fleet.ownerUserId,
          cityCode: fleet.cityCode,
        },
      });
    }

    this.fleets.set(fleet.id, fleet);
    return fleet;
  }

  assertFleetAccess(fleetId: string, callerId: string, callerRole: UserRole): FleetRecord {
    const fleet = this.fleets.get(fleetId);
    if (!fleet) {
      throw new NotFoundException('Fleet not found');
    }
    if (
      callerRole !== UserRole.ADMIN &&
      fleet.ownerUserId !== callerId &&
      !fleet.memberDriverIds.includes(callerId)
    ) {
      throw new ForbiddenException({
        code: 'ORG_ISOLATION_DENIED',
        message: 'Caller does not belong to this fleet organization',
      });
    }
    return fleet;
  }

  listFleets(callerId: string, callerRole: UserRole): FleetRecord[] {
    const all = [...this.fleets.values()];
    if (callerRole === UserRole.ADMIN) {
      return all;
    }
    return all.filter((f) => f.ownerUserId === callerId || f.memberDriverIds.includes(callerId));
  }

  assignMember(
    fleetId: string,
    callerId: string,
    callerRole: UserRole,
    input: { driverUserId: string; vehicleId?: string },
  ): FleetRecord {
    const fleet = this.assertFleetAccess(fleetId, callerId, callerRole);
    if (!fleet.memberDriverIds.includes(input.driverUserId)) {
      fleet.memberDriverIds.push(input.driverUserId);
    }
    if (input.vehicleId) {
      const veh = this.vehiclesService.getVehicleOrThrow(input.vehicleId);
      if (veh.fleetId && veh.fleetId !== fleet.id) {
        throw new ForbiddenException('Vehicle belongs to another fleet organization');
      }
      veh.fleetId = fleet.id;
      this.vehiclesService.assignToDriver(veh.id, input.driverUserId);
    }
    return fleet;
  }

  scheduleMaintenance(
    fleetId: string,
    callerId: string,
    callerRole: UserRole,
    input: {
      vehicleId: string;
      serviceType: string;
      costPaise: number;
      scheduledDateIso: string;
      notes?: string;
    },
  ): MaintenanceScheduleRecord {
    this.assertFleetAccess(fleetId, callerId, callerRole);
    const veh = this.vehiclesService.getVehicleOrThrow(input.vehicleId);
    if (veh.fleetId && veh.fleetId !== fleetId) {
      throw new ForbiddenException('Vehicle does not belong to this fleet');
    }

    const record: MaintenanceScheduleRecord = {
      id: `mnt_${randomUUID()}`,
      fleetId,
      vehicleId: input.vehicleId,
      serviceType: input.serviceType,
      costPaise: input.costPaise,
      scheduledDateIso: input.scheduledDateIso,
      status: 'SCHEDULED',
      notes: input.notes ?? null,
    };

    const existing = this.maintenance.get(fleetId) ?? [];
    existing.push(record);
    this.maintenance.set(fleetId, existing);
    return record;
  }

  recordExpense(
    fleetId: string,
    callerId: string,
    callerRole: UserRole,
    input: {
      vehicleId: string;
      energyType: FleetFuelExpenseRecord['energyType'];
      units: number;
      costPaise: number;
      vendorName: string;
      recordedAtIso?: string;
    },
  ): FleetFuelExpenseRecord {
    this.assertFleetAccess(fleetId, callerId, callerRole);
    const veh = this.vehiclesService.getVehicleOrThrow(input.vehicleId);
    if (veh.fleetId && veh.fleetId !== fleetId) {
      throw new ForbiddenException('Vehicle does not belong to this fleet');
    }

    const expense: FleetFuelExpenseRecord = {
      id: `exp_${randomUUID()}`,
      fleetId,
      vehicleId: input.vehicleId,
      energyType: input.energyType,
      units: input.units,
      costPaise: input.costPaise,
      vendorName: input.vendorName,
      recordedAtIso: input.recordedAtIso ?? new Date().toISOString(),
    };

    const existing = this.expenses.get(fleetId) ?? [];
    existing.push(expense);
    this.expenses.set(fleetId, existing);
    return expense;
  }

  getAnalytics(fleetId: string, callerId: string, callerRole: UserRole) {
    const fleet = this.assertFleetAccess(fleetId, callerId, callerRole);
    const fleetVehicles = this.vehiclesService.listByFleet(fleetId);
    const activeVehicles = fleetVehicles.filter((v) => v.isActive).length;
    const maintenanceList = this.maintenance.get(fleetId) ?? [];
    const expensesList = this.expenses.get(fleetId) ?? [];

    const totalMaintenanceCostPaise = maintenanceList.reduce((sum, m) => sum + m.costPaise, 0);
    const totalEnergyCostPaise = expensesList.reduce((sum, e) => sum + e.costPaise, 0);
    const evChargingCostPaise = expensesList
      .filter((e) => e.energyType === 'EV_CHARGING')
      .reduce((sum, e) => sum + e.costPaise, 0);

    return {
      fleetId: fleet.id,
      fleetName: fleet.name,
      cityCode: fleet.cityCode,
      totalVehicles: fleetVehicles.length,
      activeVehicles,
      utilizationPct:
        fleetVehicles.length === 0 ? 0 : Math.round((activeVehicles / fleetVehicles.length) * 100),
      assignedDriversCount: fleet.memberDriverIds.length,
      totalMaintenanceCostPaise,
      totalEnergyCostPaise,
      evChargingCostPaise,
      maintenance: maintenanceList,
      expenses: expensesList,
    };
  }

  exportOperationsCsv(fleetId: string, callerId: string, callerRole: UserRole): string {
    const analytics = this.getAnalytics(fleetId, callerId, callerRole);
    const rows = [
      ...analytics.expenses.map((e) => ({
        recordType: 'ENERGY_EXPENSE',
        id: e.id,
        vehicleId: e.vehicleId,
        detail: `${e.energyType} (${e.units})`,
        vendorOrNote: e.vendorName,
        costPaise: e.costPaise,
        timestampIso: e.recordedAtIso,
      })),
      ...analytics.maintenance.map((m) => ({
        recordType: 'MAINTENANCE',
        id: m.id,
        vehicleId: m.vehicleId,
        detail: m.serviceType,
        vendorOrNote: m.notes ?? '',
        costPaise: m.costPaise,
        timestampIso: m.scheduledDateIso,
      })),
    ];

    return toCsv(rows, [
      'recordType',
      'id',
      'vehicleId',
      'detail',
      'vendorOrNote',
      'costPaise',
      'timestampIso',
    ]);
  }
}
