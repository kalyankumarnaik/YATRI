import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';

describe('Auth & RBAC (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers, prevents duplicate email, logs in, and enforces JWT on /me', async () => {
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Aarav Tester',
        email: 'aarav.test@yatri.in',
        phone: '+919876543201',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);

    expect(regRes.body.accessToken).toBeDefined();
    expect(regRes.body.refreshToken).toBeDefined();
    expect(regRes.body.user.role).toBe('PASSENGER');
    expect(regRes.body.devOtpPreview).toMatch(/^\d{6}$/);

    // Duplicate email rejected
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Duplicate User',
        email: 'aarav.test@yatri.in',
        phone: '+919876543209',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(409);

    // Unauthenticated /me rejected
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    // Login with phone
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ phone: '+919876543201', password: 'YatriPass123' })
      .expect(200);

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`)
      .expect(200);
    expect(meRes.body.email).toBe('aarav.test@yatri.in');

    // Wrong password rejected
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'aarav.test@yatri.in', password: 'WrongPassword1' })
      .expect(401);
  });

  it('rotates refresh tokens and revokes token family on replay reuse', async () => {
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Rotation User',
        email: 'rotate@yatri.in',
        phone: '+919876543202',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);

    const initialRefresh = regRes.body.refreshToken as string;

    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: initialRefresh })
      .expect(200);

    expect(refreshRes.body.accessToken).toBeDefined();
    expect(refreshRes.body.refreshToken).not.toBe(initialRefresh);

    // Replaying the rotated-out initial refresh token triggers family revocation
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: initialRefresh })
      .expect(401);

    // Even the newer access token from that revoked family is now rejected
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${refreshRes.body.accessToken}`)
      .expect(401);
  });

  it('verifies OTP, resets password with session revocation, and enforces RBAC', async () => {
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Riya RBAC',
        email: 'riya.rbac@yatri.in',
        phone: '+919876543203',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);

    const otp = regRes.body.devOtpPreview as string;
    const accessToken = regRes.body.accessToken as string;

    // Wrong OTP fails
    await request(app.getHttpServer())
      .post('/api/v1/auth/otp/verify')
      .send({
        target: '+919876543203',
        channel: 'PHONE',
        otp: otp === '000000' ? '111111' : '000000',
      })
      .expect(400);

    // Valid OTP verifies phone
    const verifyRes = await request(app.getHttpServer())
      .post('/api/v1/auth/otp/verify')
      .send({ target: '+919876543203', channel: 'PHONE', otp })
      .expect(200);
    expect(verifyRes.body.verified).toBe(true);

    // Passenger blocked from ADMIN endpoint
    await request(app.getHttpServer())
      .get('/api/v1/auth/admin-probe')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);

    // Forgot & reset password revokes active sessions
    const fpRes = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'riya.rbac@yatri.in' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: fpRes.body.devResetTokenPreview, newPassword: 'NewYatriPass456' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'riya.rbac@yatri.in', password: 'NewYatriPass456' })
      .expect(200);

    // Optional Google OAuth returns 503 when unconfigured
    await request(app.getHttpServer())
      .post('/api/v1/auth/google')
      .send({ idToken: 'sample-token-1234567890' })
      .expect(503);
  });
});
