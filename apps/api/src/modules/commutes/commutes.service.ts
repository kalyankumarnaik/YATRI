import { randomUUID } from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { calculateFareBreakdown } from '@yatri/pricing';
import { estimateTravelDurationMinutes, haversineDistanceKm } from '@yatri/geospatial';
import { type GeoPoint, VehicleCategoryCode } from '@yatri/types';

export interface RecurringCommuteRecord {
  id: string;
  userId: string;
  title: string;
  commuteType: 'OFFICE' | 'COLLEGE';
  pickup: GeoPoint;
  destination: GeoPoint;
  daysOfWeek: number[];
  pickupTimeLocal: string;
  exceptionDatesIso: string[];
  isActive: boolean;
  estimatedSingleTripPaise: number;
  projectedMonthlyExpensePaise: number;
  recommendedPassType: 'OFFICE_COMMUTE' | 'STUDENT' | 'MONTHLY';
  createdAtIso: string;
}

@Injectable()
export class CommutesService {
  private readonly commutes = new Map<string, RecurringCommuteRecord>();

  createCommute(
    userId: string,
    input: {
      title: string;
      commuteType: 'OFFICE' | 'COLLEGE';
      pickup: GeoPoint;
      destination: GeoPoint;
      daysOfWeek: number[];
      pickupTimeLocal: string;
      exceptionDatesIso: string[];
    },
  ): RecurringCommuteRecord {
    const distKm = Math.max(1.5, haversineDistanceKm(input.pickup, input.destination));
    const durMin = estimateTravelDurationMinutes(distKm);
    const singleFare = calculateFareBreakdown({
      category:
        input.commuteType === 'COLLEGE' ? VehicleCategoryCode.CAMPUS : VehicleCategoryCode.MINI,
      distanceKm: distKm,
      durationMinutes: durMin,
    }).totalPaise;

    const monthlyTrips = Math.max(1, input.daysOfWeek.length) * 4;
    const record: RecurringCommuteRecord = {
      id: `cmt_${randomUUID()}`,
      userId,
      title: input.title,
      commuteType: input.commuteType,
      pickup: input.pickup,
      destination: input.destination,
      daysOfWeek: input.daysOfWeek,
      pickupTimeLocal: input.pickupTimeLocal,
      exceptionDatesIso: input.exceptionDatesIso,
      isActive: true,
      estimatedSingleTripPaise: singleFare,
      projectedMonthlyExpensePaise: singleFare * monthlyTrips,
      recommendedPassType: input.commuteType === 'COLLEGE' ? 'STUDENT' : 'OFFICE_COMMUTE',
      createdAtIso: new Date().toISOString(),
    };
    this.commutes.set(record.id, record);
    return record;
  }

  listCommutes(userId: string) {
    const items = [...this.commutes.values()].filter((c) => c.userId === userId);
    const totalProjectedMonthlyPaise = items
      .filter((c) => c.isActive)
      .reduce((sum, c) => sum + c.projectedMonthlyExpensePaise, 0);
    return { items, totalProjectedMonthlyPaise };
  }

  updateCommute(
    id: string,
    userId: string,
    patch: { pickupTimeLocal?: string; exceptionDatesIso?: string[]; isActive?: boolean },
  ): RecurringCommuteRecord {
    const record = this.commutes.get(id);
    if (!record) {
      throw new NotFoundException('Recurring commute schedule not found');
    }
    if (record.userId !== userId) {
      throw new ForbiddenException('Access denied for commute schedule');
    }
    if (patch.pickupTimeLocal !== undefined) record.pickupTimeLocal = patch.pickupTimeLocal;
    if (patch.exceptionDatesIso !== undefined) record.exceptionDatesIso = patch.exceptionDatesIso;
    if (patch.isActive !== undefined) record.isActive = patch.isActive;
    return record;
  }

  deleteCommute(id: string, userId: string): { deleted: boolean; id: string } {
    const record = this.commutes.get(id);
    if (!record) {
      throw new NotFoundException('Recurring commute schedule not found');
    }
    if (record.userId !== userId) {
      throw new ForbiddenException('Access denied for commute schedule');
    }
    this.commutes.delete(id);
    return { deleted: true, id };
  }
}
