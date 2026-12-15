import { VehicleCategoryCode } from '@yatri/types';

export interface VehicleCategoryConfig {
  code: VehicleCategoryCode;
  name: string;
  shortLabel: string;
  description: string;
  capacity: number;
  baseFarePaise: number;
  perKmPaise: number;
  perMinutePaise: number;
  minimumFarePaise: number;
  cancellationFeePaise: number;
  baseEtaMinutes: number;
  estimatedGCo2PerKm: number;
  vehicleRequirements: string[];
  serviceRestrictions: string[];
  supportsPooling: boolean;
  isElectricPreferred: boolean;
}

export const VEHICLE_CATEGORIES: Record<VehicleCategoryCode, VehicleCategoryConfig> = {
  [VehicleCategoryCode.BIKE]: {
    code: VehicleCategoryCode.BIKE,
    name: 'YATRI Bike',
    shortLabel: 'Bike',
    description: 'Affordable two-wheeler transportation for rapid urban hops.',
    capacity: 1,
    baseFarePaise: 2000,
    perKmPaise: 700,
    perMinutePaise: 100,
    minimumFarePaise: 2900,
    cancellationFeePaise: 1500,
    baseEtaMinutes: 3,
    estimatedGCo2PerKm: 42,
    vehicleRequirements: [
      'Two-wheeler with valid RC & insurance',
      'ISI-certified rider and pillion helmets',
    ],
    serviceRestrictions: ['Maximum 1 passenger', 'Handbag or small backpack only'],
    supportsPooling: false,
    isElectricPreferred: false,
  },
  [VehicleCategoryCode.AUTO]: {
    code: VehicleCategoryCode.AUTO,
    name: 'YATRI Auto',
    shortLabel: 'Auto',
    description: 'Convenient three-wheeler auto-rickshaw transportation.',
    capacity: 3,
    baseFarePaise: 3000,
    perKmPaise: 1100,
    perMinutePaise: 150,
    minimumFarePaise: 3900,
    cancellationFeePaise: 2000,
    baseEtaMinutes: 4,
    estimatedGCo2PerKm: 68,
    vehicleRequirements: ['CNG or Electric three-wheeler permit', 'Commercial passenger badge'],
    serviceRestrictions: ['Maximum 3 passengers', 'City municipal limits'],
    supportsPooling: false,
    isElectricPreferred: false,
  },
  [VehicleCategoryCode.MINI]: {
    code: VehicleCategoryCode.MINI,
    name: 'YATRI Mini',
    shortLabel: 'Mini',
    description: 'Affordable air-conditioned compact hatchback rides.',
    capacity: 4,
    baseFarePaise: 4500,
    perKmPaise: 1300,
    perMinutePaise: 200,
    minimumFarePaise: 6500,
    cancellationFeePaise: 3500,
    baseEtaMinutes: 5,
    estimatedGCo2PerKm: 118,
    vehicleRequirements: ['4-door compact hatchback', 'Working AC'],
    serviceRestrictions: ['Maximum 4 passengers', 'Standard cabin luggage'],
    supportsPooling: false,
    isElectricPreferred: false,
  },
  [VehicleCategoryCode.PRIME]: {
    code: VehicleCategoryCode.PRIME,
    name: 'YATRI Prime',
    shortLabel: 'Prime',
    description: 'Premium sedan transportation with top-rated captains.',
    capacity: 4,
    baseFarePaise: 6500,
    perKmPaise: 1650,
    perMinutePaise: 250,
    minimumFarePaise: 9900,
    cancellationFeePaise: 5000,
    baseEtaMinutes: 6,
    estimatedGCo2PerKm: 142,
    vehicleRequirements: ['Sedan model under 6 years old', 'Captain rating >= 4.6'],
    serviceRestrictions: ['Maximum 4 passengers', 'Up to 2 medium suitcases'],
    supportsPooling: false,
    isElectricPreferred: false,
  },
  [VehicleCategoryCode.XL]: {
    code: VehicleCategoryCode.XL,
    name: 'YATRI XL',
    shortLabel: 'XL',
    description: 'Spacious SUVs and MPVs for groups, families, and airport runs.',
    capacity: 6,
    baseFarePaise: 9000,
    perKmPaise: 2100,
    perMinutePaise: 300,
    minimumFarePaise: 14900,
    cancellationFeePaise: 7500,
    baseEtaMinutes: 7,
    estimatedGCo2PerKm: 185,
    vehicleRequirements: ['6-seater SUV/MPV', 'Dual-zone AC and roof/boot space'],
    serviceRestrictions: ['Maximum 6 passengers', 'Up to 4 large bags'],
    supportsPooling: false,
    isElectricPreferred: false,
  },
  [VehicleCategoryCode.EV]: {
    code: VehicleCategoryCode.EV,
    name: 'YATRI EV',
    shortLabel: 'EV',
    description: 'Zero-tailpipe-emission electric cabs for greener city travel.',
    capacity: 4,
    baseFarePaise: 4800,
    perKmPaise: 1350,
    perMinutePaise: 180,
    minimumFarePaise: 6900,
    cancellationFeePaise: 3500,
    baseEtaMinutes: 6,
    estimatedGCo2PerKm: 28, // Grid-adjusted lifecycle estimate
    vehicleRequirements: ['100% Battery Electric Vehicle (BEV)', 'Minimum 25% SOC at pickup'],
    serviceRestrictions: ['Maximum 4 passengers', 'Intercity range cap 120 km'],
    supportsPooling: false,
    isElectricPreferred: true,
  },
  [VehicleCategoryCode.POOL]: {
    code: VehicleCategoryCode.POOL,
    name: 'YATRI Pool',
    shortLabel: 'Pool',
    description: 'Intelligent shared rides along compatible urban corridors.',
    capacity: 3,
    baseFarePaise: 2500,
    perKmPaise: 900,
    perMinutePaise: 120,
    minimumFarePaise: 3500,
    cancellationFeePaise: 2500,
    baseEtaMinutes: 6,
    estimatedGCo2PerKm: 52, // Per-passenger allocated estimate
    vehicleRequirements: ['4-door hatchback or sedan', 'Pool matching enabled by captain'],
    serviceRestrictions: ['Maximum 2 seats per booking', 'Max detour 15 mins or 25% route'],
    supportsPooling: true,
    isElectricPreferred: false,
  },
  [VehicleCategoryCode.EXPRESS]: {
    code: VehicleCategoryCode.EXPRESS,
    name: 'YATRI Express',
    shortLabel: 'Express',
    description: 'Secure intra-city parcel pickup and OTP-verified delivery.',
    capacity: 1,
    baseFarePaise: 2800,
    perKmPaise: 950,
    perMinutePaise: 100,
    minimumFarePaise: 4500,
    cancellationFeePaise: 2000,
    baseEtaMinutes: 5,
    estimatedGCo2PerKm: 40,
    vehicleRequirements: ['Insulated weather-resistant parcel box', 'OTP delivery capability'],
    serviceRestrictions: [
      'Max weight 15 kg',
      'No hazardous, illegal, perishable, or fragile unboxed items',
    ],
    supportsPooling: false,
    isElectricPreferred: false,
  },
  [VehicleCategoryCode.CAMPUS]: {
    code: VehicleCategoryCode.CAMPUS,
    name: 'YATRI Campus',
    shortLabel: 'Campus',
    description: 'Verified student commute and inter-hostel mobility passes.',
    capacity: 4,
    baseFarePaise: 2200,
    perKmPaise: 850,
    perMinutePaise: 100,
    minimumFarePaise: 3000,
    cancellationFeePaise: 1500,
    baseEtaMinutes: 4,
    estimatedGCo2PerKm: 48,
    vehicleRequirements: [
      'Campus-authorized EV shuttle, auto, or hatchback',
      'Verified campus access decal',
    ],
    serviceRestrictions: ['Verified student account required', 'Campus pickup/drop hub corridors'],
    supportsPooling: true,
    isElectricPreferred: true,
  },
};

export const VEHICLE_CATEGORY_LIST: readonly VehicleCategoryConfig[] =
  Object.values(VEHICLE_CATEGORIES);
