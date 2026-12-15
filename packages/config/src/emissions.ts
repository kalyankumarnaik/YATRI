import { VEHICLE_CATEGORIES } from './vehicles.js';
import type { VehicleCategoryCode } from '@yatri/types';

/**
 * Reference petrol sedan baseline used to compute estimated carbon savings.
 * Values are modeled planning estimates, NOT directly measured tailpipe readings.
 */
export const BASELINE_PETROL_CAB_G_CO2_PER_KM = 148;

export const CARBON_METHODOLOGY_DISCLOSURE = {
  baselineDescription: 'Estimated against an average urban petrol cab baseline of 148 gCO2/km.',
  evAssumption:
    'YATRI EV includes an estimated upstream grid intensity allowance of 28 gCO2/km (zero direct tailpipe emissions).',
  measurementNotice:
    'All carbon emission and savings figures are transparent software estimates and not laboratory or telematics tailpipe measurements.',
} as const;

export function estimateTripCarbonSavingsGrams(
  category: VehicleCategoryCode,
  distanceKm: number,
): {
  estimatedEmissionsGrams: number;
  baselineEmissionsGrams: number;
  estimatedSavedGrams: number;
} {
  const safeDistance = Math.max(0, distanceKm);
  const factor = VEHICLE_CATEGORIES[category].estimatedGCo2PerKm;
  const estimatedEmissionsGrams = Math.round(safeDistance * factor);
  const baselineEmissionsGrams = Math.round(safeDistance * BASELINE_PETROL_CAB_G_CO2_PER_KM);
  const estimatedSavedGrams = Math.max(0, baselineEmissionsGrams - estimatedEmissionsGrams);
  return {
    estimatedEmissionsGrams,
    baselineEmissionsGrams,
    estimatedSavedGrams,
  };
}
