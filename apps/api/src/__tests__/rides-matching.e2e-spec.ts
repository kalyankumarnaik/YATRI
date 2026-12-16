import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';

describe('Rides Lifecycle & SmartMatch Concurrency (e2e)', () => {
  let app: INestApplication;
  let passengerToken: string;
  let passenger2Token: string;
  let passenger3Token: string;
  let driverToken: string;
  let driver2Token: string;

  const blrPickup = { lat: 12.9756, lng: 77.6066, address: 'MG Road Metro, BLR' };
  const blrDest = { lat: 12.9352, lng: 77.6245, address: 'Koramangala 4th Block, BLR' };

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();

    const passengerReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ananya Rider',
        email: 'ananya.rider@yatri.in',
        phone: '+919876540001',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = passengerReg.body.accessToken as string;

    const passenger2Reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Rohan Rider',
        email: 'rohan.rider@yatri.in',
        phone: '+919876540004',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passenger2Token = passenger2Reg.body.accessToken as string;

    const passenger3Reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Sneha Rider',
        email: 'sneha.rider@yatri.in',
        phone: '+919876540005',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passenger3Token = passenger3Reg.body.accessToken as string;

    const driverReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Vikram Captain',
        email: 'vikram.captain@yatri.in',
        phone: '+919876540002',
        password: 'YatriPass123',
        role: 'DRIVER',
        acceptedTerms: true,
      })
      .expect(201);
    driverToken = driverReg.body.accessToken as string;

    const driver2Reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Kiran Captain',
        email: 'kiran.captain@yatri.in',
        phone: '+919876540003',
        password: 'YatriPass123',
        role: 'DRIVER',
        acceptedTerms: true,
      })
      .expect(201);
    driver2Token = driver2Reg.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('supports idempotent booking, SmartMatch explainability, OTP ride completion, invoice, and repeat', async () => {
    const first = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: blrPickup,
        destination: blrDest,
        category: 'MINI',
        paymentMethod: 'WALLET',
        idempotencyKey: 'idem-ride-booking-001',
      })
      .expect(201);

    const dup = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: blrPickup,
        destination: blrDest,
        category: 'MINI',
        paymentMethod: 'WALLET',
        idempotencyKey: 'idem-ride-booking-001',
      })
      .expect(201);

    expect(dup.body.id).toBe(first.body.id);
    const rideId = first.body.id as string;
    const rideOtp = first.body.rideOtp as string;
    expect(rideOtp).toMatch(/^\d{4}$/);

    const dispatch = await request(app.getHttpServer())
      .post('/api/v1/matching/dispatch')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, autoAssign: false })
      .expect(200);

    expect(dispatch.body.rideStatus).toBe('MATCHING');
    expect(dispatch.body.activeOffer.driverId).toBeTruthy();
    expect(dispatch.body.activeOffer.explanation).toContain('Ranked #1');
    expect(dispatch.body.activeOffer.factors).toHaveProperty('workloadFairnessScore');

    // Assigned driver claims ride
    const accept = await request(app.getHttpServer())
      .post('/api/v1/matching/accept')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ rideId })
      .expect(200);
    expect(accept.body.rideStatus).toBe('DRIVER_ASSIGNED');

    // Driver cannot accept a second concurrent active ride from another passenger
    const secondRide = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${passenger2Token}`)
      .send({
        pickup: blrPickup,
        destination: blrDest,
        category: 'AUTO',
        paymentMethod: 'UPI',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/matching/accept')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ rideId: secondRide.body.id })
      .expect(409);

    // Complete first ride lifecycle: DRIVER_ARRIVING -> DRIVER_ARRIVED -> OTP verify -> COMPLETED
    await request(app.getHttpServer())
      .post(`/api/v1/rides/${rideId}/arriving`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/rides/${rideId}/arrived`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    // Wrong OTP rejected
    await request(app.getHttpServer())
      .post(`/api/v1/rides/${rideId}/verify-otp`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ otp: '0000' === rideOtp ? '9999' : '0000' })
      .expect(400);

    // Correct OTP starts trip
    const started = await request(app.getHttpServer())
      .post(`/api/v1/rides/${rideId}/verify-otp`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ otp: rideOtp })
      .expect(200);
    expect(started.body.status).toBe('IN_PROGRESS');

    const completed = await request(app.getHttpServer())
      .post(`/api/v1/rides/${rideId}/complete`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);
    expect(completed.body.status).toBe('COMPLETED');
    expect(completed.body.finalFarePaise).toBeGreaterThan(0);

    const invoice = await request(app.getHttpServer())
      .get(`/api/v1/rides/${rideId}/invoice`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(invoice.body.invoiceNumber).toMatch(/^INV-/);
    expect(invoice.body.totalPaise).toBe(completed.body.finalFarePaise);

    // Now driver 1's lock is released after ride completion, so driver 1 can accept secondRide
    const secondAccept = await request(app.getHttpServer())
      .post('/api/v1/matching/accept')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ rideId: secondRide.body.id })
      .expect(200);
    expect(secondAccept.body.rideStatus).toBe('DRIVER_ASSIGNED');

    // Passenger can repeat completed ride
    const repeated = await request(app.getHttpServer())
      .post(`/api/v1/rides/${rideId}/repeat`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(201);
    expect(repeated.body.id).not.toBe(rideId);
    expect(repeated.body.category).toBe('MINI');
  });

  it('handles driver rejection, timeout reassignment, and fallback to NO_DRIVER_AVAILABLE', async () => {
    const ride = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${passenger3Token}`)
      .send({
        pickup: blrPickup,
        destination: blrDest,
        category: 'EV',
        paymentMethod: 'WALLET',
      })
      .expect(201);

    const rideId = ride.body.id as string;

    // Auto-assign top candidate sim-drv-1
    const firstDispatch = await request(app.getHttpServer())
      .post('/api/v1/matching/dispatch')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, autoAssign: true })
      .expect(200);
    expect(firstDispatch.body.rideStatus).toBe('DRIVER_ASSIGNED');
    const firstDriver = firstDispatch.body.assignedDriverId as string;

    // Trigger timeout reassignment
    const reassigned = await request(app.getHttpServer())
      .post('/api/v1/matching/reassign')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, timedOutDriverId: firstDriver, autoAssign: false })
      .expect(200);

    expect(reassigned.body.excludedDriverIds).toContain(firstDriver);
    expect(reassigned.body.activeOffer.driverId).not.toBe(firstDriver);

    // Driver 2 rejects explicitly -> excluded & next candidate queued
    const driver2User = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${driver2Token}`)
      .expect(200);

    const afterReject = await request(app.getHttpServer())
      .post('/api/v1/matching/reject')
      .set('Authorization', `Bearer ${driver2Token}`)
      .send({ rideId, reason: 'Vehicle charging low' })
      .expect(200);
    expect(afterReject.body.excludedDriverIds).toContain(driver2User.body.id);

    // Exclude remaining simulated drivers via reassign until NO_DRIVER_AVAILABLE
    await request(app.getHttpServer())
      .post('/api/v1/matching/reassign')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, timedOutDriverId: 'sim-drv-2' })
      .expect(200);

    const exhausted = await request(app.getHttpServer())
      .post('/api/v1/matching/reassign')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, timedOutDriverId: 'sim-drv-3' })
      .expect(200);

    expect(exhausted.body.rideStatus).toBe('NO_DRIVER_AVAILABLE');
    expect(exhausted.body.assignedDriverId).toBeNull();
  });
});
