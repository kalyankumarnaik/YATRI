import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';

describe('YATRI Campus, Pool, Express Parcel & Commute Modules (e2e)', () => {
  let app: INestApplication;
  let user1Token: string;
  let user2Token: string;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();

    const u1 = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Aditi Student',
        email: 'aditi.campus@yatri.in',
        phone: '+919876548801',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    user1Token = u1.body.accessToken as string;

    const u2 = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Karthik PoolMate',
        email: 'karthik.pool@yatri.in',
        phone: '+919876548802',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    user2Token = u2.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('verifies institutional student domains and creates event shuttles on Campus API', async () => {
    const campuses = await request(app.getHttpServer())
      .get('/api/v1/campus/list?city=BLR')
      .expect(200);
    expect(campuses.body.length).toBeGreaterThanOrEqual(2);

    // Mismatched domain rejected
    await request(app.getHttpServer())
      .post('/api/v1/campus/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        campusId: 'cmp-blr-iisc',
        collegeEmail: 'aditi@gmail.com',
        studentIdNumber: 'IISC2026042',
        graduationYear: 2028,
      })
      .expect(400);

    const verified = await request(app.getHttpServer())
      .post('/api/v1/campus/verify')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        campusId: 'cmp-blr-iisc',
        collegeEmail: 'aditi@iisc.ac.in',
        studentIdNumber: 'IISC2026042',
        graduationYear: 2028,
      })
      .expect(201);
    expect(verified.body.status).toBe('VERIFIED');

    await request(app.getHttpServer())
      .post('/api/v1/campus/event-shuttles')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        campusId: 'cmp-blr-iisc',
        eventName: 'Pravega Tech Fest',
        seatsRequested: 12,
        pickupGate: 'IISc Main Gate, CV Raman Rd',
        departureIso: '2026-12-20T18:00:00.000Z',
      })
      .expect(201);
  });

  it('matches compatible Pool riders, masks co-passenger IDs, and handles pool leave', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/pool')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
        destination: { lat: 12.9352, lng: 77.6245, address: 'Koramangala' },
        seats: 1,
      })
      .expect(201);
    const poolId = created.body.id as string;

    // Compatible corridor join succeeds
    const joined = await request(app.getHttpServer())
      .post(`/api/v1/pool/${poolId}/join`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        pickup: { lat: 12.968, lng: 77.612, address: 'Richmond Circle' },
        destination: { lat: 12.936, lng: 77.625, address: 'Koramangala 3rd Block' },
        seats: 1,
      })
      .expect(200);
    expect(joined.body.compatibility.compatible).toBe(true);
    expect(joined.body.pool.occupiedSeats).toBe(2);
    expect(
      joined.body.pool.participants.some((p: { userId: string }) => p.userId === 'redacted-copax'),
    ).toBe(true);

    // Leave pool recalculates remaining solo share
    const afterLeave = await request(app.getHttpServer())
      .post(`/api/v1/pool/${poolId}/leave`)
      .set('Authorization', `Bearer ${user2Token}`)
      .expect(200);
    expect(afterLeave.body.occupiedSeats).toBe(1);
  });

  it('enforces Express parcel prohibited-items guard & dual OTPs and manages recurring Commutes', async () => {
    // Missing prohibited-item confirmation fails 400
    await request(app.getHttpServer())
      .post('/api/v1/parcels')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        senderName: 'Aditi',
        senderPhone: '+919876548801',
        receiverName: 'Ramesh',
        receiverPhone: '+919876548809',
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
        dropoff: { lat: 12.9784, lng: 77.6408, address: 'Indiranagar' },
        size: 'SMALL',
        weightKg: 2.5,
        confirmedNoProhibitedItems: false,
      })
      .expect(400);

    const booked = await request(app.getHttpServer())
      .post('/api/v1/parcels')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        senderName: 'Aditi',
        senderPhone: '+919876548801',
        receiverName: 'Ramesh',
        receiverPhone: '+919876548809',
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
        dropoff: { lat: 12.9784, lng: 77.6408, address: 'Indiranagar' },
        size: 'MEDIUM',
        weightKg: 3.5,
        instructions: 'Leave with reception desk',
        confirmedNoProhibitedItems: true,
      })
      .expect(201);
    const parcelId = booked.body.id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/parcels/${parcelId}/pickup`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ otp: booked.body.pickupOtp })
      .expect(200);

    const delivered = await request(app.getHttpServer())
      .post(`/api/v1/parcels/${parcelId}/deliver`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ otp: booked.body.deliveryOtp, proofNote: 'Signed at security desk' })
      .expect(200);
    expect(delivered.body.status).toBe('DELIVERED');

    // Recurring commute creation, patch, and deletion
    const commute = await request(app.getHttpServer())
      .post('/api/v1/commutes')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        title: 'Weekday IISc Lab Commute',
        commuteType: 'COLLEGE',
        pickup: { lat: 12.9756, lng: 77.6066, address: 'MG Road' },
        destination: { lat: 13.0219, lng: 77.5671, address: 'IISc Main Gate' },
        daysOfWeek: [1, 2, 3, 4, 5],
        pickupTimeLocal: '08:30',
        exceptionDatesIso: ['2026-12-25'],
      })
      .expect(201);
    expect(commute.body.recommendedPassType).toBe('STUDENT');

    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/commutes/${commute.body.id}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ pickupTimeLocal: '08:45', isActive: false })
      .expect(200);
    expect(updated.body.pickupTimeLocal).toBe('08:45');

    await request(app.getHttpServer())
      .delete(`/api/v1/commutes/${commute.body.id}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .expect(200);
  });
});
