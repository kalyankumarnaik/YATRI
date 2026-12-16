import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';

describe('YATRI Shield Safety, NightGuard, Trip Sharing & YATRI Green (e2e)', () => {
  let app: INestApplication;
  let passengerToken: string;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();

    const reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Nisha SafetyRider',
        email: 'nisha.shield@yatri.in',
        phone: '+919876547701',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = reg.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('logs simulated SOS alerts, manages expiring/revoked trip shares, and returns Green disclosures', async () => {
    const ride = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
        destination: { lat: 12.9352, lng: 77.6245, address: 'Koramangala' },
        category: 'EV',
        paymentMethod: 'WALLET',
        tripTag: 'NIGHTGUARD',
      })
      .expect(201);
    const rideId = ride.body.id as string;

    // Trigger SOS incident — clearly flagged simulated dispatch without false 112 claims
    const sos = await request(app.getHttpServer())
      .post('/api/v1/safety/incidents')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        rideId,
        alertType: 'SOS',
        severity: 'CRITICAL',
        description: 'Unexpected detour near flyover',
        lat: 12.96,
        lng: 77.61,
      })
      .expect(201);
    expect(sos.body.isSimulatedDispatch).toBe(true);
    expect(sos.body.disclaimer).toContain('Simulated YATRI Shield');

    // Create privacy-preserving trip share link & verify public view
    const share = await request(app.getHttpServer())
      .post('/api/v1/safety/share')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, ttlMinutes: 60, recipientLabel: 'Mom' })
      .expect(201);
    const token = share.body.token as string;

    const pubView = await request(app.getHttpServer())
      .get(`/api/v1/safety/share/${token}`)
      .expect(200);
    expect(pubView.body.recipientLabel).toBe('Mom');
    expect(pubView.body.pickupCoords.lat).toBe(12.9756);

    // Expired view check
    const expiredIso = new Date(Date.now() + 120 * 60_000).toISOString();
    await request(app.getHttpServer())
      .get(`/api/v1/safety/share/${token}?nowIso=${expiredIso}`)
      .expect(410);

    // Revoke share link -> immediately returns 410 Gone
    await request(app.getHttpServer())
      .post(`/api/v1/safety/share/${token}/revoke`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    await request(app.getHttpServer()).get(`/api/v1/safety/share/${token}`).expect(410);

    // NightGuard check-in & well-lit hubs
    const checkIn = await request(app.getHttpServer())
      .post('/api/v1/safety/check-in')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, status: 'SAFE' })
      .expect(200);
    expect(checkIn.body.nonDiscriminatoryPolicy).toContain('identically');

    const hubs = await request(app.getHttpServer())
      .get('/api/v1/safety/well-lit-hubs?lat=12.9756&lng=77.6066')
      .expect(200);
    expect(hubs.body.length).toBeGreaterThan(0);

    // YATRI Green carbon summary with modeled baseline methodology disclosure
    const green = await request(app.getHttpServer())
      .get('/api/v1/green/summary')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(green.body.estimatedSavedGrams).toBeGreaterThan(0);
    expect(green.body.methodology.measurementNotice).toContain('not laboratory');
  });
});
