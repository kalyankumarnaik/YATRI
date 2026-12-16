import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';
import { RealtimeService } from '../modules/realtime/realtime.service';

describe('Realtime Tracking, Telemetry Throttling & In-App Messages (e2e)', () => {
  let app: INestApplication;
  let realtimeService: RealtimeService;
  let passengerToken: string;
  let outsiderToken: string;
  let driverToken: string;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();
    realtimeService = app.get(RealtimeService);

    const pReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Tara LiveRider',
        email: 'tara.live@yatri.in',
        phone: '+919876541101',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = pReg.body.accessToken as string;

    const oReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Outsider User',
        email: 'outsider.live@yatri.in',
        phone: '+919876541102',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    outsiderToken = oReg.body.accessToken as string;

    const dReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Arjun LiveCaptain',
        email: 'arjun.live@yatri.in',
        phone: '+919876541103',
        password: 'YatriPass123',
        role: 'DRIVER',
        acceptedTerms: true,
      })
      .expect(201);
    driverToken = dReg.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('throttles rapid GPS updates, tags simulated GPS, detects staleness, and recovers state', async () => {
    const rideRes = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
        destination: { lat: 12.9352, lng: 77.6245, address: 'Koramangala' },
        category: 'MINI',
        paymentMethod: 'WALLET',
      })
      .expect(201);

    const rideId = rideRes.body.id as string;

    await request(app.getHttpServer())
      .post('/api/v1/matching/accept')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ rideId })
      .expect(200);

    // First telemetry accepted via REST
    const firstGps = await request(app.getHttpServer())
      .post('/api/v1/realtime/telemetry')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        rideId,
        lat: 12.975,
        lng: 77.607,
        speedKmh: 30,
        isSimulated: false,
      })
      .expect(200);
    expect(firstGps.body.accepted).toBe(true);
    expect(firstGps.body.telemetry.isSimulated).toBe(false);

    // Rapid follow-up within 1000ms is throttled
    const throttledGps = await request(app.getHttpServer())
      .post('/api/v1/realtime/telemetry')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        rideId,
        lat: 12.974,
        lng: 77.608,
        speedKmh: 32,
        isSimulated: false,
      })
      .expect(200);
    expect(throttledGps.body.throttled).toBe(true);
    expect(throttledGps.body.accepted).toBe(false);

    // Simulated GPS step explicitly tags isSimulated: true and updates ETA
    const simStep = await request(app.getHttpServer())
      .post(`/api/v1/realtime/rides/${rideId}/simulate-step`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(simStep.body.telemetry.isSimulated).toBe(true);
    expect(simStep.body.etaMinutes).toBeGreaterThanOrEqual(1);

    // Messages enforce ride participant authorization & card redaction
    await request(app.getHttpServer())
      .post(`/api/v1/messages/rides/${rideId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ content: 'Can I see this chat?' })
      .expect(403);

    const sentMsg = await request(app.getHttpServer())
      .post(`/api/v1/messages/rides/${rideId}`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ content: 'I am near Gate 2; test card 4111222233334444 ignored' })
      .expect(201);
    expect(sentMsg.body.content).toContain('[REDACTED_CARD]');
    expect(sentMsg.body.content).not.toContain('4111222233334444');

    // Reconnection sync snapshot includes latest telemetry & chat history
    const syncFresh = await request(app.getHttpServer())
      .get(`/api/v1/realtime/rides/${rideId}/sync`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(syncFresh.body.messages.length).toBe(1);
    expect(syncFresh.body.telemetryStale).toBe(false);

    // Simulated future clock (>15s stale window) marks GPS telemetry as stale
    const futureMs = Date.now() + 30_000;
    const syncStale = await request(app.getHttpServer())
      .get(`/api/v1/realtime/rides/${rideId}/sync?nowMs=${futureMs}`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(syncStale.body.telemetryStale).toBe(true);

    // Route deviation unit assertion via RealtimeService directly
    const farOffRoute = realtimeService.ingestLocationUpdate({
      driverId: 'dev-check-driver',
      rideId,
      lat: 13.05,
      lng: 77.75,
      isSimulated: true,
      nowMs: futureMs + 5000,
    });
    expect(farOffRoute.deviation?.deviated).toBe(true);
  });
});
