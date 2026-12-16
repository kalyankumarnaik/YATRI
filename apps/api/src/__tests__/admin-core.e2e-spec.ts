import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';
import { AuthService } from '../modules/auth/auth.service';

describe('Admin Core Governance, KYC Approvals, Feature Flags & Audit Logs (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let passengerToken: string;
  let passengerId: string;
  let driverToken: string;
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

    const authService = app.get(AuthService);
    const adminReg = await authService.register({
      fullName: 'Chief Admin',
      email: 'root.admin@yatri.in',
      phone: '+919876541201',
      password: 'YatriPass123',
      role: 'ADMIN',
    });
    adminToken = adminReg.accessToken;

    const pReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Regular Passenger',
        email: 'reg.pax@yatri.in',
        phone: '+919876541202',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = pReg.body.accessToken as string;
    passengerId = pReg.body.user.id as string;

    const dReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Pending Captain',
        email: 'pend.drv@yatri.in',
        phone: '+919876541203',
        password: 'YatriPass123',
        role: 'DRIVER',
        acceptedTerms: true,
      })
      .expect(201);
    driverToken = dReg.body.accessToken as string;
    driverUserId = dReg.body.user.id as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects non-admin users, verifies pending driver KYC, manages flags/config, and emits audit logs', async () => {
    // Strictly blocks non-admin access
    await request(app.getHttpServer())
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .put('/api/v1/admin/feature-flags/farelock_enabled')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ enabled: false })
      .expect(403);

    // Driver onboards KYC
    await request(app.getHttpServer())
      .post('/api/v1/drivers/onboard')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        licenceNumber: 'KA02202600044',
        licenceExpiresAtIso: '2029-12-31T00:00:00.000Z',
      })
      .expect(201);

    const pending = await request(app.getHttpServer())
      .get('/api/v1/admin/drivers/pending')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(pending.body.some((d: { userId: string }) => d.userId === driverUserId)).toBe(true);

    // Admin approves Captain KYC
    const reviewed = await request(app.getHttpServer())
      .post(`/api/v1/admin/drivers/${driverUserId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'VERIFIED', note: 'DL verified' })
      .expect(200);
    expect(reviewed.body.kycStatus).toBe('VERIFIED');

    // Suspend & reactivate passenger with audit logging
    const suspended = await request(app.getHttpServer())
      .patch(`/api/v1/admin/users/${passengerId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);
    expect(suspended.body.isActive).toBe(false);

    // Update feature flag, system config & open fraud investigation
    const flag = await request(app.getHttpServer())
      .put('/api/v1/admin/feature-flags/smartmatch_v2')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ enabled: true, rolloutPct: 80 })
      .expect(200);
    expect(flag.body.rolloutPct).toBe(80);

    await request(app.getHttpServer())
      .put('/api/v1/admin/config/max_surge_multiplier_bps')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ value: '18000', category: 'PRICING' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/admin/fraud-cases')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ targetUserId: passengerId, reason: 'Multiple referral attempts', severity: 'MEDIUM' })
      .expect(201);

    const logs = await request(app.getHttpServer())
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(logs.body.length).toBeGreaterThanOrEqual(4);

    const csv = await request(app.getHttpServer())
      .get('/api/v1/admin/audit-logs/export.csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(csv.text).toContain('DRIVER_KYC_REVIEWED');
  });
});
