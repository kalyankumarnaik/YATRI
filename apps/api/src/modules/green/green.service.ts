import { Injectable } from '@nestjs/common';
import { CARBON_METHODOLOGY_DISCLOSURE, estimateTripCarbonSavingsGrams } from '@yatri/config';
import { VehicleCategoryCode } from '@yatri/types';
import { RidesService } from '../rides/rides.service';

const TRANSIT_CONNECTIONS = [
  {
    id: 'trn-blr-mg',
    cityCode: 'BLR',
    stationName: 'MG Road Namma Metro (Purple Line)',
    suggestedLastMileCategory: VehicleCategoryCode.EV,
    estimatedTimeSavingMin: 14,
  },
  {
    id: 'trn-hyd-hitec',
    cityCode: 'HYD',
    stationName: 'HITEC City Hyderabad Metro (Blue Line)',
    suggestedLastMileCategory: VehicleCategoryCode.BIKE,
    estimatedTimeSavingMin: 11,
  },
] as const;

@Injectable()
export class GreenService {
  constructor(private readonly ridesService: RidesService) {}

  getSustainabilitySummary(userId: string) {
    const myRides = this.ridesService.listRidesForUser(userId, 'PASSENGER');
    const sustainableTrips = myRides.filter(
      (r) =>
        r.category === VehicleCategoryCode.EV ||
        r.category === VehicleCategoryCode.POOL ||
        r.category === VehicleCategoryCode.BIKE,
    );

    const sampleBaselineTrips =
      myRides.length > 0
        ? myRides.map((r) => ({ category: r.category, distanceKm: r.estimatedDistanceKm }))
        : [
            { category: VehicleCategoryCode.EV, distanceKm: 6.4 },
            { category: VehicleCategoryCode.POOL, distanceKm: 8.2 },
          ];

    let estimatedEmissionsGrams = 0;
    let baselineEmissionsGrams = 0;
    let estimatedSavedGrams = 0;

    for (const t of sampleBaselineTrips) {
      const calc = estimateTripCarbonSavingsGrams(t.category, t.distanceKm);
      estimatedEmissionsGrams += calc.estimatedEmissionsGrams;
      baselineEmissionsGrams += calc.baselineEmissionsGrams;
      estimatedSavedGrams += calc.estimatedSavedGrams;
    }

    const badges = [
      { id: 'bdg-green-start', label: 'Greener Commuter', earned: true },
      {
        id: 'bdg-ev-1kg',
        label: '1kg+ CO2e Modeled Savings',
        earned: estimatedSavedGrams >= 1000,
      },
      {
        id: 'bdg-5-ev',
        label: '5 Low-Emission Trips',
        earned: sustainableTrips.length >= 5,
      },
    ];

    const challenges = [
      {
        id: 'chl-ev-week',
        title: 'Take 3 YATRI EV or Pool rides this week',
        progress: sustainableTrips.length,
        target: 3,
        rewardPoints: 120,
      },
    ];

    return {
      totalTripsEvaluated: sampleBaselineTrips.length,
      usesSamplePreviewData: myRides.length === 0,
      estimatedEmissionsGrams,
      baselineEmissionsGrams,
      estimatedSavedGrams,
      greenRewardPointsEstimate: Math.round(estimatedSavedGrams / 50),
      badges,
      challenges,
      transitConnections: TRANSIT_CONNECTIONS,
      methodology: CARBON_METHODOLOGY_DISCLOSURE,
    };
  }
}
