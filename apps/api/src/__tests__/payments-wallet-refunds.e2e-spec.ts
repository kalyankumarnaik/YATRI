import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';
import { signSandboxWebhookPayload } from '../modules/payments/payments.service';
import { RefundsService } from '../modules/refunds/refunds.service';

describe('Wallet Ledger, Payments Sandbox Webhooks & Refunds (e2e)', () => {
  let app: INestApplication;
  let refundsService: RefundsService;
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
    refundsService = app.get(RefundsService);

    const reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Devika Finance',
        email: 'devika.pay@yatri.in',
        phone: '+919876545501',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = reg.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('prevents wallet overdraft, processes idempotent topups & wallet debits, and credits refunds', async () => {
    // Insufficient funds rejected on direct wallet ride checkout
    const ride1 = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
        destination: { lat: 12.9352, lng: 77.6245, address: 'Koramangala' },
        category: 'MINI',
        paymentMethod: 'WALLET',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/payments/orders')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        rideId: ride1.body.id,
        method: 'WALLET',
        idempotencyKey: 'pay-overdraft-001',
      })
      .expect(400);

    // Top-up twice with identical idempotency key credits only once
    await request(app.getHttpServer())
      .post('/api/v1/wallet/topup')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        amountPaise: 50_000,
        provider: 'UPI',
        idempotencyKey: 'topup-idem-001',
      })
      .expect(201);

    const dupTopup = await request(app.getHttpServer())
      .post('/api/v1/wallet/topup')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        amountPaise: 50_000,
        provider: 'UPI',
        idempotencyKey: 'topup-idem-001',
      })
      .expect(201);
    expect(dupTopup.body.deduplicated).toBe(true);
    expect(dupTopup.body.wallet.balancePaise).toBe(50_000);

    // Wallet payment succeeds atomically & ignores duplicate order idempotency key
    const order = await request(app.getHttpServer())
      .post('/api/v1/payments/orders')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        rideId: ride1.body.id,
        method: 'WALLET',
        idempotencyKey: 'pay-wallet-002',
      })
      .expect(201);
    expect(order.body.status).toBe('CAPTURED');

    const walletAfterPay = await request(app.getHttpServer())
      .get('/api/v1/wallet')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(walletAfterPay.body.balancePaise).toBe(50_000 - order.body.amountPaise);

    // Request refund exceeding total fails
    await request(app.getHttpServer())
      .post('/api/v1/refunds')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        paymentId: order.body.id,
        amountPaise: order.body.amountPaise + 5000,
        reason: 'Excess refund attempt',
      })
      .expect(400);

    // Valid partial refund request + idempotent settlement restores balance
    const refundReq = await request(app.getHttpServer())
      .post('/api/v1/refunds')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        paymentId: order.body.id,
        amountPaise: 2500,
        reason: 'Route detour adjustment',
      })
      .expect(201);

    const processed = await refundsService.processRefund(refundReq.body.id, 'support-admin-1');
    expect(processed.status).toBe('PROCESSED');
    await refundsService.processRefund(refundReq.body.id, 'support-admin-1'); // idempotent replay

    const walletAfterRefund = await request(app.getHttpServer())
      .get('/api/v1/wallet')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(walletAfterRefund.body.balancePaise).toBe(50_000 - order.body.amountPaise + 2500);
  });

  it('verifies Razorpay sandbox webhook HMAC signatures and rejects forged or replayed events', async () => {
    const reg2 = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Rohan Webhook',
        email: 'rohan.hook@yatri.in',
        phone: '+919876545502',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    const token2 = reg2.body.accessToken as string;

    const ride = await request(app.getHttpServer())
      .post('/api/v1/rides')
      .set('Authorization', `Bearer ${token2}`)
      .send({
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
        destination: { lat: 12.9784, lng: 77.6408, address: 'Indiranagar' },
        category: 'AUTO',
        paymentMethod: 'RAZORPAY',
      })
      .expect(201);

    const order = await request(app.getHttpServer())
      .post('/api/v1/payments/orders')
      .set('Authorization', `Bearer ${token2}`)
      .send({
        rideId: ride.body.id,
        method: 'RAZORPAY',
        idempotencyKey: 'rzp-order-001',
      })
      .expect(201);
    expect(order.body.isSandbox).toBe(true);
    expect(order.body.providerOrderId).toMatch(/^order_sbx_/);

    const webhookBody = {
      eventId: 'evt_sbx_001',
      event: 'payment.captured' as const,
      orderId: order.body.providerOrderId as string,
      providerPaymentId: 'pay_sbx_99001',
    };

    // Forged signature must fail 400
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhooks/razorpay')
      .set('x-razorpay-signature', 'invalid-hmac-signature')
      .send(webhookBody)
      .expect(400);

    const validSig = signSandboxWebhookPayload(JSON.stringify(webhookBody));
    const verified = await request(app.getHttpServer())
      .post('/api/v1/payments/webhooks/razorpay')
      .set('x-razorpay-signature', validSig)
      .send(webhookBody)
      .expect(200);
    expect(verified.body.paymentStatus).toBe('CAPTURED');
    expect(verified.body.deduplicated).toBe(false);

    // Webhook replay with same eventId is deduplicated
    const replay = await request(app.getHttpServer())
      .post('/api/v1/payments/webhooks/razorpay')
      .set('x-razorpay-signature', validSig)
      .send(webhookBody)
      .expect(200);
    expect(replay.body.deduplicated).toBe(true);
  });
});
