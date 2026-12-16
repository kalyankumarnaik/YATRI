import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';

describe('AI Assistant Bridge, Confirmation Gate & Analytics (e2e)', () => {
  let app: INestApplication;
  let passengerToken: string;
  let fleetManagerToken: string;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();

    const pReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Maya AI Rider',
        email: 'maya.ai@yatri.in',
        phone: '+919876549901',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = pReg.body.accessToken as string;

    const fmReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Siddharth Analyst',
        email: 'sid.analytics@yatri.in',
        phone: '+919876549902',
        password: 'YatriPass123',
        role: 'FLEET_MANAGER',
        acceptedTerms: true,
      })
      .expect(201);
    fleetManagerToken = fmReg.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('provides rule-based AI assistant fallback with confirmation gate & SmartDemand estimate', async () => {
    const compare = await request(app.getHttpServer())
      .post('/api/v1/ai/query')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ message: 'Compare an auto and a cab', currentCity: 'BLR' })
      .expect(200);

    expect(compare.body.fallbackUsed).toBe(true);
    expect(compare.body.requiresConfirmation).toBe(true);
    expect(compare.body.fareComparison.length).toBeGreaterThanOrEqual(2);

    const confirmRes = await request(app.getHttpServer())
      .post('/api/v1/ai/confirm')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ actionId: compare.body.draftAction.actionId, confirmed: true })
      .expect(200);
    expect(confirmRes.body.executed).toBe(true);

    const demand = await request(app.getHttpServer())
      .post('/api/v1/ai/demand-predict')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ zoneId: 'zn-blr-mgroad', hour: 9, dayOfWeek: 1, weatherRain: 0.4 })
      .expect(200);
    expect(demand.body.is_synthetic_model).toBe(true);
    expect(demand.body.predicted_rides).toBeGreaterThan(20);
  });

  it('enforces RBAC on /api/v1/analytics/overview and returns demand heatmap', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/analytics/overview')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(403);

    const overview = await request(app.getHttpServer())
      .get('/api/v1/analytics/overview')
      .set('Authorization', `Bearer ${fleetManagerToken}`)
      .expect(200);
    expect(overview.body).toHaveProperty('categoryBreakdown');

    const heatmap = await request(app.getHttpServer())
      .get('/api/v1/analytics/demand-heatmap?hour=18&dayOfWeek=3')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(heatmap.body.isSyntheticModel).toBe(true);
    expect(heatmap.body.zones.length).toBeGreaterThan(0);
  });
});
