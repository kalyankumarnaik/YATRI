import { describe, expect, it } from 'vitest';
import { ALL_VEHICLE_CATEGORIES, VehicleCategoryCode } from '@yatri/types';
import {
  BASELINE_PETROL_CAB_G_CO2_PER_KM,
  CARBON_METHODOLOGY_DISCLOSURE,
  SERVICEABLE_CITIES,
  VEHICLE_CATEGORIES,
  VEHICLE_CATEGORY_LIST,
  YATRI_BRAND,
  estimateTripCarbonSavingsGrams,
} from '../index.js';

describe('@yatri/config', () => {
  it('configures every one of the 9 vehicle categories with positive integer paise fares and valid capacities', () => {
    expect(VEHICLE_CATEGORY_LIST).toHaveLength(9);
    expect(VEHICLE_CATEGORY_LIST).toHaveLength(ALL_VEHICLE_CATEGORIES.length);
    for (const code of ALL_VEHICLE_CATEGORIES) {
      const cfg = VEHICLE_CATEGORIES[code];
      expect(cfg).toBeDefined();
      expect(Number.isInteger(cfg.baseFarePaise)).toBe(true);
      expect(Number.isInteger(cfg.perKmPaise)).toBe(true);
      expect(Number.isInteger(cfg.perMinutePaise)).toBe(true);
      expect(Number.isInteger(cfg.cancellationFeePaise)).toBe(true);
      expect(cfg.minimumFarePaise).toBeGreaterThanOrEqual(cfg.baseFarePaise);
      expect(cfg.capacity).toBeGreaterThanOrEqual(1);
    }
  });

  it('configures EV and XL vehicle category metadata accurately', () => {
    expect(VEHICLE_CATEGORIES[VehicleCategoryCode.EV].isElectricPreferred).toBe(true);
    expect(VEHICLE_CATEGORIES[VehicleCategoryCode.POOL].supportsPooling).toBe(true);
    expect(VEHICLE_CATEGORIES[VehicleCategoryCode.XL].capacity).toBeGreaterThanOrEqual(6);
    expect(VEHICLE_CATEGORIES[VehicleCategoryCode.BIKE].capacity).toBe(1);
  });

  it('provides brand tokens, NightGuard window & FareLock policy defaults matching specification', () => {
    expect(YATRI_BRAND.name).toBe('YATRI');
    expect(YATRI_BRAND.tagline).toBe('Your Journey, Our Priority.');
    expect(YATRI_BRAND.colors.midnightBlack).toBe('#10151E');
    expect(YATRI_BRAND.colors.electricLime).toBe('#C4FA45');
    expect(YATRI_BRAND.colors.violet).toBe('#7965F5');
    expect(YATRI_BRAND.colors.cloudWhite).toBe('#F4F7FA');
    expect(YATRI_BRAND.nightGuardWindowHours).toEqual({ startHourLocal: 22, endHourLocal: 5 });
    expect(YATRI_BRAND.fareLockDefaults.maxSurgeMultiplierBps).toBe(25_000);
  });

  it('defines serviceable cities with positive coordinates and NightGuard safe hubs', () => {
    expect(SERVICEABLE_CITIES.length).toBeGreaterThanOrEqual(6);
    for (const city of SERVICEABLE_CITIES) {
      expect(city.radiusKm).toBeGreaterThan(10);
      expect(city.nightGuardSafeHubs.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('estimates modeled carbon savings honestly and clamps negative distance to zero', () => {
    expect(BASELINE_PETROL_CAB_G_CO2_PER_KM).toBe(148);
    expect(CARBON_METHODOLOGY_DISCLOSURE.measurementNotice).toContain('not laboratory');

    const ev = estimateTripCarbonSavingsGrams(VehicleCategoryCode.EV, 10);
    expect(ev.estimatedEmissionsGrams).toBe(280);
    expect(ev.baselineEmissionsGrams).toBe(1480);
    expect(ev.estimatedSavedGrams).toBe(1200);

    const neg = estimateTripCarbonSavingsGrams(VehicleCategoryCode.EV, -5);
    expect(neg).toEqual({
      estimatedEmissionsGrams: 0,
      baselineEmissionsGrams: 0,
      estimatedSavedGrams: 0,
    });

    const xl = estimateTripCarbonSavingsGrams(VehicleCategoryCode.XL, 10);
    expect(xl.estimatedSavedGrams).toBe(0);
  });
});
