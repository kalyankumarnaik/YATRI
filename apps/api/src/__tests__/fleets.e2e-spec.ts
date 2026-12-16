import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';

describe('Fleets Organization Isolation, Maintenance, Expenses & CSV Export (e2e)', () => {
  let app: INestApplication;
  let fleetManagerAToken: string;
  let fleetManagerBToken: string;
  let driverUserId: string;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();

    const fmA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Rakesh FleetA',
        email: 'rakesh.fleeta@yatri.in',
        phone: '+919876544401',
        password: 'YatriPass123',
        role: 'FLEET_MANAGER',
        acceptedTerms: true,
      })
      .expect(201);
    fleetManagerAToken = fmA.body.accessToken as string;

    const fmB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Nitin FleetB',
        email: 'nitin.fleetb@yatri.in',
        phone: '+919876544402',
        password: 'YatriPass123',
        role: 'FLEET_MANAGER',
        acceptedTerms: true,
      })
      .expect(201);
    fleetManagerBToken = fmB.body.accessToken as string;

    const drv = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Fleet Driver',
        email: 'drv.fleeta@yatri.in',
        phone: '+919876544403',
        password: 'YatriPass123',
        role: 'DRIVER',
        acceptedTerms: true,
      })
      .expect(201);
    driverUserId = drv.body.user.id as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('enforces strict org isolation and exports formula-safe CSV operations report', async () => {
    const fleet = await request(app.getHttpServer())
      .post('/api/v1/fleets')
      .set('Authorization', `Bearer ${fleetManagerAToken}`)
      .send({
        name: 'Deccan EV Fleet Partners',
        cityCode: 'BLR',
        registrationCode: 'DECCAN-EV-01',
      })
      .expect(201);
    const fleetId = fleet.body.id as string;

    const veh = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set('Authorization', `Bearer ${fleetManagerAToken}`)
      .send({
        registrationNumber: 'KA05EV9001',
        category: 'EV',
        make: 'MG',
        model: 'ZS EV',
        year: 2025,
        color: 'Black',
        capacity: 4,
        isEv: true,
        supportsPool: false,
        insuranceExpiresAtIso: '2028-01-01T00:00:00.000Z',
        fleetId,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/fleets/${fleetId}/members`)
      .set('Authorization', `Bearer ${fleetManagerAToken}`)
      .send({ driverUserId, vehicleId: veh.body.id })
      .expect(201);

    // Other Fleet Manager organization MUST be denied access (403 Forbidden)
    await request(app.getHttpServer())
      .get(`/api/v1/fleets/${fleetId}/analytics`)
      .set('Authorization', `Bearer ${fleetManagerBToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/fleets/${fleetId}/export.csv`)
      .set('Authorization', `Bearer ${fleetManagerBToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/fleets/${fleetId}/maintenance`)
      .set('Authorization', `Bearer ${fleetManagerAToken}`)
      .send({
        vehicleId: veh.body.id,
        serviceType: 'Battery Thermal Inspection',
        costPaise: 150_000,
        scheduledDateIso: '2026-12-22T09:00:00.000Z',
      })
      .expect(201);

    // Record fuel/EV expense with CSV formula-injection payload to test escaping
    await request(app.getHttpServer())
      .post(`/api/v1/fleets/${fleetId}/expenses`)
      .set('Authorization', `Bearer ${fleetManagerAToken}`)
      .send({
        vehicleId: veh.body.id,
        energyType: 'EV_CHARGING',
        units: 34.5,
        costPaise: 42_000,
        vendorName: '=SUM(A1:A5) BESCOM',
      })
      .expect(201);

    const analytics = await request(app.getHttpServer())
      .get(`/api/v1/fleets/${fleetId}/analytics`)
      .set('Authorization', `Bearer ${fleetManagerAToken}`)
      .expect(200);
    expect(analytics.body.totalVehicles).toBe(1);
    expect(analytics.body.evChargingCostPaise).toBe(42_000);
    expect(analytics.body.totalMaintenanceCostPaise).toBe(150_000);

    const csvRes = await request(app.getHttpServer())
      .get(`/api/v1/fleets/${fleetId}/export.csv`)
      .set('Authorization', `Bearer ${fleetManagerAToken}`)
      .expect(200);
    expect(csvRes.text).toContain("'=SUM(A1:A5) BESCOM");
    expect(csvRes.text).toContain('EV_CHARGING');
  });
});
