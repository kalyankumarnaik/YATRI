import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';
import { DriversService } from '../modules/drivers/drivers.service';

describe('Drivers Onboarding, KYC Gating, Vehicles & Payouts (e2e)', () => {
  let app: INestApplication;
  let driversService: DriversService;
  let driverToken: string;
  let passengerToken: string;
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
    driversService = app.get(DriversService);

    const dReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Suresh Captain',
        email: 'suresh.driver@yatri.in',
        phone: '+919876543301',
        password: 'YatriPass123',
        role: 'DRIVER',
        acceptedTerms: true,
      })
      .expect(201);
    driverToken = dReg.body.accessToken as string;
    driverUserId = dReg.body.user.id as string;

    const pReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Meena Passenger',
        email: 'meena.pax@yatri.in',
        phone: '+919876543302',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = pReg.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('onboards driver, masks bank info, gates going online until KYC verified, and settles payouts', async () => {
    // Passengers cannot onboard as captains
    await request(app.getHttpServer())
      .post('/api/v1/drivers/onboard')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        licenceNumber: 'KA01202600001',
        licenceExpiresAtIso: '2029-12-31T00:00:00.000Z',
      })
      .expect(403);

    const onboard = await request(app.getHttpServer())
      .post('/api/v1/drivers/onboard')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        licenceNumber: 'KA01202600099',
        licenceExpiresAtIso: '2029-12-31T00:00:00.000Z',
        bankAccountNumber: '123456789012',
        bankIfsc: 'HDFC0001234',
        upiVpa: 'suresh@upi',
      })
      .expect(201);

    expect(onboard.body.bankAccountLast4).toBe('****9012');
    expect(onboard.body.kycStatus).toBe('PENDING');

    // Invalid HTTPS URL / non-whitelisted document rejected
    await request(app.getHttpServer())
      .post('/api/v1/drivers/documents')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        docType: 'DRIVING_LICENCE',
        documentUrl: 'javascript:alert(1)',
        mimeType: 'image/png',
      })
      .expect(400);

    // Expiring soon document triggers expiry warning
    await request(app.getHttpServer())
      .post('/api/v1/drivers/documents')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        docType: 'INSURANCE',
        documentUrl: 'https://docs.yatri.in/kyc/ins-001.pdf',
        mimeType: 'application/pdf',
        expiresAtIso: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .expect(201);

    const docs = await request(app.getHttpServer())
      .get('/api/v1/drivers/documents')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);
    expect(docs.body[0].expiringSoon).toBe(true);

    // Cannot go online while KYC is PENDING
    await request(app.getHttpServer())
      .patch('/api/v1/drivers/availability')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ isOnline: true })
      .expect(400);

    // Admin reviews & verifies driver KYC
    driversService.reviewKyc(driverUserId, 'admin-test-id', {
      status: 'VERIFIED',
      note: 'Documents verified',
    });

    const online = await request(app.getHttpServer())
      .patch('/api/v1/drivers/availability')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ isOnline: true, lat: 12.975, lng: 77.606 })
      .expect(200);
    expect(online.body.isOnline).toBe(true);
    expect(online.body.isAvailable).toBe(true);

    // Earnings & payout request
    const earnings = await request(app.getHttpServer())
      .get('/api/v1/drivers/earnings')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);
    expect(earnings.body.commissionBps).toBe(1500);
    expect(earnings.body.withdrawableBalancePaise).toBeGreaterThan(50_000);

    const payout = await request(app.getHttpServer())
      .post('/api/v1/drivers/payouts')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ amountPaise: 50_000 })
      .expect(201);
    expect(payout.body.status).toBe('SETTLED');

    // EV charging stations & training completion
    const hubs = await request(app.getHttpServer())
      .get('/api/v1/drivers/ev-charging-hubs?city=BLR')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);
    expect(hubs.body.length).toBeGreaterThan(0);

    const trainingDone = await request(app.getHttpServer())
      .post('/api/v1/drivers/training/trn-safety/complete')
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);
    expect(trainingDone.body.find((t: { id: string }) => t.id === 'trn-safety').completed).toBe(
      true,
    );
  });

  it('registers and toggles vehicles with duplicate registration conflict guard', async () => {
    const veh = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        registrationNumber: 'KA01AB4321',
        category: 'EV',
        make: 'Tata',
        model: 'Tigorev',
        year: 2025,
        color: 'Electric Lime',
        capacity: 4,
        isEv: true,
        supportsPool: false,
        insuranceExpiresAtIso: '2028-06-30T00:00:00.000Z',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        registrationNumber: 'KA01AB4321',
        category: 'EV',
        make: 'Tata',
        model: 'Tigorev',
        year: 2025,
        color: 'White',
        capacity: 4,
        isEv: true,
        supportsPool: false,
        insuranceExpiresAtIso: '2028-06-30T00:00:00.000Z',
      })
      .expect(409);

    const toggled = await request(app.getHttpServer())
      .patch(`/api/v1/vehicles/${veh.body.id}/active`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ isActive: false })
      .expect(200);
    expect(toggled.body.isActive).toBe(false);
  });
});
