import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';

describe('Locations, Pricing, FareLock & Passenger Profile (e2e)', () => {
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
        fullName: 'Meera Locator',
        email: 'meera.loc@yatri.in',
        phone: '+919876543250',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = reg.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('provides autocomplete, reverse geocode, route estimate, nearby drivers, zones, and safe hubs', async () => {
    const auto = await request(app.getHttpServer())
      .get('/api/v1/locations/autocomplete?q=Metro&city=BLR')
      .expect(200);
    expect(auto.body.length).toBeGreaterThan(0);

    const rev = await request(app.getHttpServer())
      .get('/api/v1/locations/reverse?lat=12.9756&lng=77.6066')
      .expect(200);
    expect(rev.body.serviceable).toBe(true);
    expect(rev.body.cityCode).toBe('BLR');

    const route = await request(app.getHttpServer())
      .post('/api/v1/locations/route-estimate')
      .send({
        pickup: { lat: 12.9756, lng: 77.6066 },
        destination: { lat: 12.9352, lng: 77.6245 },
      })
      .expect(201);
    expect(route.body.distanceKm).toBeGreaterThan(3);

    const nearby = await request(app.getHttpServer())
      .get('/api/v1/locations/nearby-drivers?lat=12.9756&lng=77.6066')
      .expect(200);
    expect(nearby.body.every((d: { isSimulated: boolean }) => d.isSimulated === true)).toBe(true);

    const hubs = await request(app.getHttpServer())
      .get('/api/v1/locations/safe-hubs?lat=12.9756&lng=77.6066')
      .expect(200);
    expect(hubs.body.length).toBeGreaterThan(0);
  });

  it('estimates all 9 categories and locks/verifies a FareLock quote', async () => {
    const cats = await request(app.getHttpServer()).get('/api/v1/pricing/categories').expect(200);
    expect(cats.body).toHaveLength(9);

    const est = await request(app.getHttpServer())
      .post('/api/v1/pricing/estimate')
      .send({
        pickup: { lat: 12.9756, lng: 77.6066 },
        destination: { lat: 12.9352, lng: 77.6245 },
        promoCode: 'YATRIGREEN',
      })
      .expect(201);
    expect(est.body.quotes).toHaveLength(9);

    const locked = await request(app.getHttpServer())
      .post('/api/v1/pricing/farelock')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: { lat: 12.9756, lng: 77.6066 },
        destination: { lat: 12.9352, lng: 77.6245 },
        category: 'EV',
        lockSeconds: 180,
      })
      .expect(201);
    expect(locked.body.quoteId).toMatch(/^flq_/);
    expect(locked.body.signature).toHaveLength(64);

    const verified = await request(app.getHttpServer())
      .post('/api/v1/pricing/farelock/verify')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ quoteId: locked.body.quoteId })
      .expect(201);
    expect(verified.body.quoteId).toBe(locked.body.quoteId);
  });

  it('manages passenger preferences, emergency contacts, addresses, and DPDP data export', async () => {
    await request(app.getHttpServer())
      .patch('/api/v1/passengers/preferences')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ preferEv: true, nightGuardEnabled: true })
      .expect(200);

    const contact = await request(app.getHttpServer())
      .post('/api/v1/passengers/emergency-contacts')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ name: 'Rohan', phone: '+919800112233', relation: 'Brother', notifyNightGuard: true })
      .expect(201);
    expect(contact.body.id).toBeDefined();

    const addr = await request(app.getHttpServer())
      .post('/api/v1/passengers/addresses')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        label: 'HOME',
        title: 'Home',
        address: 'Indiranagar, Bengaluru',
        lat: 12.9784,
        lng: 77.6408,
      })
      .expect(201);
    expect(addr.body.label).toBe('HOME');

    const exp = await request(app.getHttpServer())
      .get('/api/v1/users/me/export')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(exp.body.account.email).toBe('meera.loc@yatri.in');
  });
});
