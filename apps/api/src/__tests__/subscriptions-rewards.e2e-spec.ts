import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';
import { RewardsService } from '../modules/rewards/rewards.service';

describe('YATRI Plus Subscriptions, Rewards Ledger & Referral Abuse Prevention (e2e)', () => {
  let app: INestApplication;
  let rewardsService: RewardsService;
  let userAToken: string;
  let userAId: string;
  let userBToken: string;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();
    rewardsService = app.get(RewardsService);

    const aReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Asha Commuter',
        email: 'asha.plus@yatri.in',
        phone: '+919876546601',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    userAToken = aReg.body.accessToken as string;
    userAId = aReg.body.user.id as string;

    const bReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Rahul Referee',
        email: 'rahul.ref@yatri.in',
        phone: '+919876546602',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    userBToken = bReg.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists 6 configurable plans, validates Student eligibility, and redeems ride credits', async () => {
    const plans = await request(app.getHttpServer()).get('/api/v1/subscriptions/plans').expect(200);
    expect(plans.body).toHaveLength(6);

    // Student plan rejects non-.edu email
    await request(app.getHttpServer())
      .post('/api/v1/subscriptions/purchase')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        planType: 'STUDENT',
        autoRenew: false,
        paymentMethod: 'UPI',
        studentVerifiedEmail: 'asha@gmail.com',
      })
      .expect(400);

    // Purchase Daily Pass via UPI sandbox & redeem 1 credit
    const sub = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/purchase')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        planType: 'DAILY',
        autoRenew: true,
        paymentMethod: 'UPI',
      })
      .expect(201);
    expect(sub.body.remainingCredits).toBe(4);
    expect(sub.body.expiryWarning).toBe(true);

    const redeemed = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/redeem-credit')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ rideId: 'ride-sub-use-1', discountSavedPaise: 2500 })
      .expect(200);
    expect(redeemed.body.subscription.remainingCredits).toBe(3);

    const mySubs = await request(app.getHttpServer())
      .get('/api/v1/subscriptions/me')
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    expect(mySubs.body.totalSavedPaise).toBe(2500);

    const cancelled = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/cancel')
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    expect(cancelled.body.status).toBe('CANCELLED');
  });

  it('prevents self-referral & matching device fraud while allowing genuine reward redemptions', async () => {
    // Generate referral code for User A anchored with device fingerprint
    const refA = await request(app.getHttpServer())
      .get('/api/v1/referrals/me?deviceFingerprint=dev-fp-user-a-001')
      .set('Authorization', `Bearer ${userAToken}`)
      .expect(200);
    const code = refA.body.referralCode as string;

    // Self-referral must fail 400
    await request(app.getHttpServer())
      .post('/api/v1/referrals/claim')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ referralCode: code, deviceFingerprint: 'dev-fp-other' })
      .expect(400);

    // Matching device fingerprint fraud check must fail 400
    await request(app.getHttpServer())
      .post('/api/v1/referrals/claim')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ referralCode: code, deviceFingerprint: 'dev-fp-user-a-001' })
      .expect(400);

    // Genuine claim from distinct user & distinct device succeeds
    await request(app.getHttpServer())
      .post('/api/v1/referrals/claim')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ referralCode: code, deviceFingerprint: 'dev-fp-user-b-999' })
      .expect(200);

    // Duplicate referral claim by User B blocked 409
    await request(app.getHttpServer())
      .post('/api/v1/referrals/claim')
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ referralCode: code, deviceFingerprint: 'dev-fp-user-b-999' })
      .expect(409);

    // User A earned 100 referral points -> redeem 40 points to Wallet
    rewardsService.creditPoints({
      userId: userAId,
      points: 60,
      source: 'GREEN_EV_BONUS',
      description: 'EV bonus',
      dedupKey: 'ev-bonus-test-1',
    });

    const redeemed = await request(app.getHttpServer())
      .post('/api/v1/rewards/redeem')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ points: 40 })
      .expect(200);
    expect(redeemed.body.creditedPaise).toBe(1000);
    expect(redeemed.body.walletBalancePaise).toBeGreaterThanOrEqual(1000);
  });
});
