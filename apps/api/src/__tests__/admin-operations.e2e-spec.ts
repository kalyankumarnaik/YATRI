import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';
import { AuthService } from '../modules/auth/auth.service';

describe('Admin Operations: Pricing Rules, Zones, Promos, Campaigns & Health (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let passengerId: string;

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
      fullName: 'Ops Admin',
      email: 'ops.admin@yatri.in',
      phone: '+919876541301',
      password: 'YatriPass123',
      role: 'ADMIN',
    });
    adminToken = adminReg.accessToken;

    const pReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Campaign Recipient',
        email: 'camp.pax@yatri.in',
        phone: '+919876541302',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerId = pReg.body.user.id as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('configures categories, zones, pricing rules, promos, campaigns, and system health', async () => {
    const cat = await request(app.getHttpServer())
      .put('/api/v1/admin/categories/EV')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true, maxSurgeBps: 15000 })
      .expect(200);
    expect(cat.body.maxSurgeBps).toBe(15000);

    // Reject surge cap exceeding 3.0x (30000 bps)
    await request(app.getHttpServer())
      .put('/api/v1/admin/categories/MINI')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ maxSurgeBps: 50000 })
      .expect(400);

    const zone = await request(app.getHttpServer())
      .put('/api/v1/admin/zones/BLR')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isServiceable: true, demandMultiplierCapBps: 18000 })
      .expect(200);
    expect(zone.body.demandMultiplierCapBps).toBe(18000);

    const rule = await request(app.getHttpServer())
      .post('/api/v1/admin/pricing-rules')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        category: 'EV',
        cityCode: 'BLR',
        baseFarePaise: 3500,
        perKmPaise: 1200,
        perMinPaise: 150,
        maxDemandMultiplierBps: 16000,
      })
      .expect(201);
    expect(rule.body.cityCode).toBe('BLR');

    const promo = await request(app.getHttpServer())
      .post('/api/v1/admin/promos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'CAMPUS50',
        discountPct: 20,
        maxDiscountPaise: 5000,
        expiresAtIso: '2027-06-30T23:59:59.000Z',
      })
      .expect(201);
    expect(promo.body.code).toBe('CAMPUS50');

    const camp = await request(app.getHttpServer())
      .post('/api/v1/admin/campaigns/notify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        targetUserIds: [passengerId],
        title: 'YATRI Campus Promo',
        body: 'Use code CAMPUS50 for 20% off EV campus rides.',
      })
      .expect(200);
    expect(camp.body.recipientsCount).toBe(1);

    const health = await request(app.getHttpServer())
      .get('/api/v1/admin/system-health')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(health.body.status).toBe('HEALTHY');
  });
});
