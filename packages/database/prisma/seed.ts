import { randomBytes, scryptSync } from 'node:crypto';
import { PrismaClient, UserRoleEnum, VerificationStatusEnum } from '@prisma/client';
import { SERVICEABLE_CITIES, VEHICLE_CATEGORY_LIST } from '@yatri/config';

const prisma = new PrismaClient();

function hashPasswordScrypt(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export async function seedDatabase(): Promise<void> {
  const roleSeeds = [
    {
      code: UserRoleEnum.PASSENGER,
      name: 'Passenger',
      description: 'Book rides, manage wallet, safety & passes',
    },
    {
      code: UserRoleEnum.DRIVER,
      name: 'Driver / Captain',
      description: 'Accept rides, verify OTP, track earnings',
    },
    {
      code: UserRoleEnum.FLEET_MANAGER,
      name: 'Fleet Manager',
      description: 'Manage vehicles, drivers, and expenses',
    },
    {
      code: UserRoleEnum.SUPPORT_AGENT,
      name: 'Support Agent',
      description: 'Resolve tickets, disputes, and escalations',
    },
    {
      code: UserRoleEnum.ADMIN,
      name: 'Administrator',
      description: 'Platform configuration, KYC, and analytics',
    },
  ];

  for (const r of roleSeeds) {
    await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: r,
    });
  }

  for (const cat of VEHICLE_CATEGORY_LIST) {
    await prisma.vehicleCategory.upsert({
      where: { code: cat.code },
      update: {
        name: cat.name,
        description: cat.description,
        capacity: cat.capacity,
        baseFarePaise: cat.baseFarePaise,
        perKmPaise: cat.perKmPaise,
        perMinutePaise: cat.perMinutePaise,
        minimumFarePaise: cat.minimumFarePaise,
        cancellationFeePaise: cat.cancellationFeePaise,
        estimatedGCo2PerKm: cat.estimatedGCo2PerKm,
        supportsPooling: cat.supportsPooling,
        isElectricPreferred: cat.isElectricPreferred,
      },
      create: {
        code: cat.code,
        name: cat.name,
        description: cat.description,
        capacity: cat.capacity,
        baseFarePaise: cat.baseFarePaise,
        perKmPaise: cat.perKmPaise,
        perMinutePaise: cat.perMinutePaise,
        minimumFarePaise: cat.minimumFarePaise,
        cancellationFeePaise: cat.cancellationFeePaise,
        estimatedGCo2PerKm: cat.estimatedGCo2PerKm,
        supportsPooling: cat.supportsPooling,
        isElectricPreferred: cat.isElectricPreferred,
      },
    });
  }

  for (const city of SERVICEABLE_CITIES) {
    await prisma.serviceZone.upsert({
      where: { cityCode_name: { cityCode: city.code, name: `${city.name} Core` } },
      update: {
        centerLat: city.center.lat,
        centerLng: city.center.lng,
        radiusKm: city.radiusKm,
      },
      create: {
        cityCode: city.code,
        name: `${city.name} Core`,
        centerLat: city.center.lat,
        centerLng: city.center.lng,
        radiusKm: city.radiusKm,
      },
    });
  }

  const demoPassword = process.env.DEMO_SEED_PASSWORD ?? 'YatriDemo!2026';
  const demoUsers = [
    {
      email: 'passenger@yatri.local',
      phone: '+919800000001',
      fullName: 'Aarav Passenger',
      roleCode: UserRoleEnum.PASSENGER,
    },
    {
      email: 'captain@yatri.local',
      phone: '+919800000002',
      fullName: 'Vikram Captain',
      roleCode: UserRoleEnum.DRIVER,
    },
    {
      email: 'fleet@yatri.local',
      phone: '+919800000003',
      fullName: 'Meera Fleet',
      roleCode: UserRoleEnum.FLEET_MANAGER,
    },
    {
      email: 'support@yatri.local',
      phone: '+919800000004',
      fullName: 'Rohan Support',
      roleCode: UserRoleEnum.SUPPORT_AGENT,
    },
    {
      email: 'admin@yatri.local',
      phone: '+919800000005',
      fullName: 'Priya Admin',
      roleCode: UserRoleEnum.ADMIN,
    },
  ];

  const createdUsers: Record<string, string> = {};
  for (const u of demoUsers) {
    const role = await prisma.role.findUnique({ where: { code: u.roleCode } });
    const record = await prisma.user.upsert({
      where: { email: u.email },
      update: { fullName: u.fullName, roleCode: u.roleCode, roleId: role?.id },
      create: {
        email: u.email,
        phone: u.phone,
        fullName: u.fullName,
        passwordHash: hashPasswordScrypt(demoPassword),
        roleCode: u.roleCode,
        roleId: role?.id,
        isEmailVerified: true,
        isPhoneVerified: true,
      },
    });
    createdUsers[u.roleCode] = record.id;

    await prisma.wallet.upsert({
      where: { userId: record.id },
      update: {},
      create: { userId: record.id, balancePaise: 50000 },
    });

    await prisma.rewardAccount.upsert({
      where: { userId: record.id },
      update: {},
      create: { userId: record.id, pointsBalance: 250, lifetimeEarned: 250, tier: 'SILVER' },
    });
  }

  const passengerId = createdUsers[UserRoleEnum.PASSENGER]!;
  await prisma.passengerProfile.upsert({
    where: { userId: passengerId },
    update: {},
    create: { userId: passengerId, preferEv: true, nightGuardEnabled: true },
  });

  const driverUserId = createdUsers[UserRoleEnum.DRIVER]!;
  const driverProfile = await prisma.driverProfile.upsert({
    where: { userId: driverUserId },
    update: {},
    create: {
      userId: driverUserId,
      licenceNumber: 'KA01-2024-0098123',
      licenceExpiresAt: new Date('2030-12-31T00:00:00Z'),
      kycStatus: VerificationStatusEnum.VERIFIED,
      isOnline: true,
      isAvailable: true,
      currentLat: 12.974,
      currentLng: 77.604,
      lastLocationAt: new Date(),
    },
  });

  const fleetUserId = createdUsers[UserRoleEnum.FLEET_MANAGER]!;
  const fleet = await prisma.fleet.upsert({
    where: { registrationCode: 'YATRI-BLR-FLEET-01' },
    update: {},
    create: {
      organizationName: 'Bengaluru Green Mobility Fleet',
      registrationCode: 'YATRI-BLR-FLEET-01',
      cityCode: 'BLR',
      managerId: fleetUserId,
    },
  });

  await prisma.vehicle.upsert({
    where: { registrationNumber: 'KA01EV2026' },
    update: {},
    create: {
      registrationNumber: 'KA01EV2026',
      categoryCode: 'EV',
      driverId: driverProfile.id,
      fleetId: fleet.id,
      make: 'Tata',
      model: 'XPRES-T EV',
      year: 2025,
      color: 'Midnight Black',
      capacity: 4,
      isEv: true,
      supportsPool: true,
      insuranceExpiresAt: new Date('2028-06-30T00:00:00Z'),
    },
  });

  const subscriptionPlans = [
    {
      planType: 'DAILY' as const,
      name: 'Daily Pass',
      description: '2 discounted rides in 24h',
      pricePaise: 4900,
      rideCredits: 2,
      discountPct: 12,
      durationDays: 1,
    },
    {
      planType: 'WEEKLY' as const,
      name: 'Weekly Pass',
      description: '10 discounted rides for 7 days',
      pricePaise: 19900,
      rideCredits: 10,
      discountPct: 15,
      durationDays: 7,
    },
    {
      planType: 'MONTHLY' as const,
      name: 'Monthly Pass',
      description: '40 rides with extended FareLock',
      pricePaise: 69900,
      rideCredits: 40,
      discountPct: 18,
      durationDays: 30,
    },
    {
      planType: 'STUDENT' as const,
      name: 'Student Pass',
      description: '35 campus & pool rides',
      pricePaise: 39900,
      rideCredits: 35,
      discountPct: 25,
      durationDays: 30,
    },
    {
      planType: 'OFFICE_COMMUTE' as const,
      name: 'Office Commute Pass',
      description: '44 weekday commute credits',
      pricePaise: 89900,
      rideCredits: 44,
      discountPct: 20,
      durationDays: 30,
    },
    {
      planType: 'FAMILY' as const,
      name: 'Family Pass',
      description: '60 shared credits for families',
      pricePaise: 129900,
      rideCredits: 60,
      discountPct: 20,
      durationDays: 30,
    },
  ];

  for (const plan of subscriptionPlans) {
    await prisma.subscriptionPlan.upsert({
      where: { planType: plan.planType },
      update: plan,
      create: plan,
    });
  }

  await prisma.campus.upsert({
    where: { code: 'BLR-TECH' },
    update: {},
    create: {
      code: 'BLR-TECH',
      name: 'Bengaluru Tech University Hub',
      cityCode: 'BLR',
      emailDomain: 'campus.edu.in',
      pickupHubs: ['Main Academic Gate', 'Hostel Block C', 'Central Library Plaza'],
      discountPct: 25,
    },
  });

  await prisma.promoCode.upsert({
    where: { code: 'YATRIGREEN' },
    update: {},
    create: {
      code: 'YATRIGREEN',
      description: '15% off EV & Pool rides up to ₹50',
      discountPct: 15,
      maxDiscountPaise: 5000,
      minFarePaise: 4900,
      validFrom: new Date('2026-01-01T00:00:00Z'),
      validUntil: new Date('2028-12-31T23:59:59Z'),
    },
  });

  await prisma.featureFlag.upsert({
    where: { key: 'yatri.smartmatch.enabled' },
    update: {},
    create: {
      key: 'yatri.smartmatch.enabled',
      enabled: true,
      description: 'Enable weighted SmartMatch dispatch',
    },
  });
}

if (process.argv[1]?.endsWith('seed.ts')) {
  seedDatabase()
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
