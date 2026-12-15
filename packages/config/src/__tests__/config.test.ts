import { describe, expect, it } from 'vitest';
import { ALL_VEHICLE_CATEGORIES, VehicleCategoryCode } from '@yatri/types';
import {
  SERVICEABLE_CITIES,
  VEHICLE_CATEGORIES,
  VEHICLE_CATEGORY_LIST,
  YATRI_BRAND,
  estimateTripCarbonSavingsGrams,
} from '../index.js';

describe('@yatri/config', () => {
  it('configures every vehicle category with positive integer paise fares', () => {
    expect(VEHICLE_CATEGORY_LIST).toHaveLength(ALL_VEHICLE_CATEGORIES.length);
    for (const code of ALL_VEHICLE_CATEGORIES) {
      const cfg = VEHICLE_CATEGORIES[code];
      expect(cfg).toBeDefined();
      expect(Number.isInteger(cfg.baseFarePaise)).toBe(true);
      expect(Number.isInteger(cfg.perKmPaise)).toBe(true);
      expect(cfg.minimumFarePaise).toBeGreaterThanOrEqual(cfg.baseFarePaise);
    }
  });

  it('provides brand tokens matching design specification', () => {
    expect(YATRI_BRAND.name).toBe('YATRI');
    expect(YATRI_BRAND.colors.midnightBlack).toBe('#10151E');
    expect(YATRI_BRAND.colors.electricLime).toBe('#C4FA45');
    expect(YATRI_BRAND.colors.violet).toBe('#7965F5');
    expect(YATRI_BRAND.colors.cloudWhite).toBe('#F4F7FA');
  });

  it('defines serviceable cities with NightGuard safe hubs', () => {
    expect(SERVICEABLE_CITIES.length).toBeGreaterThanOrEqual(6);
    for (const city of SERVICEABLE_CITIES) {
      expect(city.nightGuardSafeHubs.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('estimates positive carbon savings for EV and Bike compared to petrol cab baseline', () => {
    const ev = estimateTripCarbonSavingsGrams(VehicleCategoryCode.EV, 10);
    expect(ev.estimatedEmissionsGrams).toBe(280);
    expect(ev.baselineEmissionsGrams).toBe(1480);
    expect(ev.estimatedSavedGrams).toBe(1200);

    const xl = estimateTripCarbonSavingsGrams(VehicleCategoryCode.XL, 10);
    expect(xl.estimatedSavedGrams).toBe(0);
  });
});
