import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';

describe('YATRI Cross-Module Full EV Mobility Journey (e2e)', () => {
  let app: INestApplication;
  let passengerToken: string;
  let driverToken: string;

  const blrPickup = { lat: 12.9756, lng: 77.6066, address: 'MG Road Metro Safe Hub, BLR' };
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

    const pReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Kavya JourneyPassenger',
        email: 'kavya.journey@yatri.in',
        phone: '+919876590001',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = pReg.body.accessToken as string;

    const dReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Suresh JourneyCaptain',
        email: 'suresh.journey@yatri.in',
        phone: '+919876590002',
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

  it('executes complete Auth -> TopUp -> FareLock -> Dispatch -> Accept -> SimGPS -> Chat -> OTP Complete -> Wallet Capture -> Invoice -> Shield Share -> Support workflow', async () => {
    // 1. Wallet top-up in integer paise
    const topup = await request(app.getHttpServer())
      .post('/api/v1/wallet/topup')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        amountPaise: 100_000,
        provider: 'UPI',
        idempotencyKey: 'journey-topup-001',
      })
      .expect(201);
    expect(topup.body.wallet.balancePaise).toBe(100_000);

    // 2. Lock EV FareLock quote
    const fareLock = await request(app.getHttpServer())
      .post('/api/v1/pricing/farelock')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: blrPickup,
        destination: blrDest,
        category: 'EV',
        lockSeconds: 240,
      })
      .expect(201);
    const quoteId = fareLock.body.quoteId as string;

    // 3. Book ride bound to FareLock quote
    const booking = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: blrPickup,
        destination: blrDest,
        category: 'EV',
        paymentMethod: 'WALLET',
        fareLockQuoteId: quoteId,
        tripTag: 'STANDARD',
        idempotencyKey: 'journey-ride-001',
      })
      .expect(201);
    const rideId = booking.body.id as string;
    const rideOtp = booking.body.rideOtp as string;

    // 4. SmartMatch dispatch & Captain acceptance
    await request(app.getHttpServer())
      .post('/api/v1/matching/dispatch')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, preferEv: true, autoAssign: false })
      .expect(200);

    const accepted = await request(app.getHttpServer())
      .post('/api/v1/matching/accept')
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ rideId })
      .expect(200);
    expect(accepted.body.rideStatus).toBe('DRIVER_ASSIGNED');

    // 5. Captain arrives & verifies OTP; telemetry & chat run during ride
    await request(app.getHttpServer())
      .post(`/api/v1/rides/${rideId}/arriving`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/rides/${rideId}/arrived`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(200);

    const simStep = await request(app.getHttpServer())
      .post(`/api/v1/realtime/rides/${rideId}/simulate-step`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(simStep.body.telemetry.isSimulated).toBe(true);

    const chat = await request(app.getHttpServer())
      .post(`/api/v1/messages/rides/${rideId}`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ content: 'At MG Road Gate 2 now' })
      .expect(201);
    expect(chat.body.content).toBe('At MG Road Gate 2 now');

    // 6. Share trip live link via YATRI Shield
    const share = await request(app.getHttpServer())
      .post('/api/v1/safety/share')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({ rideId, ttlMinutes: 90, recipientLabel: 'Sister' })
      .expect(201);
    expect(share.body.token).toBeTruthy();

    // 7. Start trip via OTP & complete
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

    // 8. Capture wallet payment & verify reduced wallet balance
    const payment = await request(app.getHttpServer())
      .post('/api/v1/payments/orders')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        rideId,
        method: 'WALLET',
        idempotencyKey: 'journey-pay-001',
      })
      .expect(201);
    expect(payment.body.status).toBe('CAPTURED');

    const walletCheck = await request(app.getHttpServer())
      .get('/api/v1/wallet')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(walletCheck.body.balancePaise).toBe(100_000 - payment.body.amountPaise);

    // 9. Invoice + Green methodology check + Support inquiry linked to completed ride
    const invoice = await request(app.getHttpServer())
      .get(`/api/v1/rides/${rideId}/invoice`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(invoice.body.invoiceNumber).toMatch(/^INV-/);

    const green = await request(app.getHttpServer())
      .get('/api/v1/green/summary')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(green.body.methodology.measurementNotice).toContain('not laboratory');

    const ticket = await request(app.getHttpServer())
      .post('/api/v1/support/tickets')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        rideId,
        category: 'LOST_ITEM',
        priority: 'LOW',
        subject: 'Checking umbrella pickup inquiry',
        description: 'Left small folding umbrella near EV boot.',
      })
      .expect(201);
    expect(ticket.body.requesterEmailMasked).toBe('k***@yatri.in');
  });
});
