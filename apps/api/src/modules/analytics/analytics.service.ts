import { Injectable } from '@nestjs/common';
import { UserRole, VehicleCategoryCode } from '@yatri/types';
import { RidesService } from '../rides/rides.service';
import { DriversService } from '../drivers/drivers.service';
import { SafetyService } from '../safety/safety.service';

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly ridesService: RidesService,
    private readonly driversService: DriversService,
    private readonly safetyService: SafetyService,
  ) {}

  getOverview() {
    const allRides = this.ridesService.listRidesForUser('analytics', UserRole.ADMIN);
    const completed = allRides.filter((r) => r.status === 'COMPLETED');
    const cancelled = allRides.filter((r) => r.status === 'CANCELLED');
    const active = allRides.filter(
      (r) =>
        r.status === 'REQUESTED' ||
        r.status === 'MATCHING' ||
        r.status === 'DRIVER_ASSIGNED' ||
        r.status === 'DRIVER_ARRIVING' ||
        r.status === 'DRIVER_ARRIVED' ||
        r.status === 'IN_PROGRESS',
    );

    const categoryBreakdown: Record<string, number> = {};
    for (const cat of Object.values(VehicleCategoryCode)) {
      categoryBreakdown[cat] = allRides.filter((r) => r.category === cat).length;
    }

    const totalRevenuePaise = completed.reduce(
      (sum, r) => sum + (r.finalFarePaise ?? r.lockedFarePaise),
      0,
    );
    const platformCommissionPaise = Math.round(totalRevenuePaise * 0.15);

    const drivers = this.driversService.listAllDrivers();
    const incidents = this.safetyService.listIncidents('analytics', UserRole.ADMIN);

    return {
      totalRides: allRides.length,
      activeRides: active.length,
      completedRides: completed.length,
      cancelledRides: cancelled.length,
      cancellationRatePct:
        allRides.length === 0 ? 0 : Number(((cancelled.length / allRides.length) * 100).toFixed(1)),
      totalRevenuePaise,
      platformCommissionPaise,
      registeredDriversCount: drivers.length,
      safetyIncidentsCount: incidents.length,
      categoryBreakdown,
    };
  }

  getDemandHeatmap(hour = 9, dayOfWeek = 2) {
    const isPeak = (hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20);
    const boost = isPeak && dayOfWeek < 5 ? 1.45 : 0.85;
    return {
      hour,
      dayOfWeek,
      isSyntheticModel: true,
      zones: [
        {
          zoneId: 'zn-blr-mgroad',
          name: 'MG Road & CBD',
          lat: 12.9756,
          lng: 77.6066,
          intensity: Math.min(1, Number((0.62 * boost).toFixed(2))),
        },
        {
          zoneId: 'zn-blr-indiranagar',
          name: 'Indiranagar 100ft Rd',
          lat: 12.9784,
          lng: 77.6408,
          intensity: Math.min(1, Number((0.55 * boost).toFixed(2))),
        },
        {
          zoneId: 'zn-blr-koramangala',
          name: 'Koramangala 4th Block',
          lat: 12.9352,
          lng: 77.6245,
          intensity: Math.min(1, Number((0.58 * boost).toFixed(2))),
        },
        {
          zoneId: 'zn-blr-iisc',
          name: 'IISc Campus Gate',
          lat: 13.0219,
          lng: 77.5671,
          intensity: Math.min(1, Number((0.46 * boost).toFixed(2))),
        },
      ],
    };
  }
}
