import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';
import { NotificationsService } from '../modules/notifications/notifications.service';

describe('Notifications Inbox, Deduplication & Simulated Delivery (e2e)', () => {
  let app: INestApplication;
  let notificationsService: NotificationsService;
  let passengerToken: string;
  let passengerId: string;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.NODE_ENV = 'test';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await configureApp(app);
    await app.init();
    notificationsService = app.get(NotificationsService);

    const reg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Kabir Alerts',
        email: 'kabir.alerts@yatri.in',
        phone: '+919876542201',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = reg.body.accessToken as string;
    passengerId = reg.body.user.id as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('enforces RBAC on dispatch and delivers deduplicated inbox items with read state', async () => {
    // Non-admin passenger cannot dispatch arbitrary admin notifications
    await request(app.getHttpServer())
      .post('/api/v1/notifications/dispatch')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        userId: passengerId,
        channel: 'EMAIL',
        category: 'RIDE_CONFIRMED',
        title: 'Unauthorized',
        body: 'Should fail RBAC check',
      })
      .expect(403);

    // Internal system notification dispatches cleanly across IN_APP and simulated EMAIL
    const first = await notificationsService.send({
      userId: passengerId,
      channel: 'IN_APP',
      category: 'RIDE_CONFIRMED',
      title: 'Ride Confirmed',
      body: 'Captain dispatched for pickup at MG Road.',
      deduplicationKey: 'notif-e2e-dedup-1',
    });
    expect(first.receipt.status).toBe('DELIVERED');

    const dup = await notificationsService.send({
      userId: passengerId,
      channel: 'IN_APP',
      category: 'RIDE_CONFIRMED',
      title: 'Ride Confirmed',
      body: 'Duplicate emission ignored.',
      deduplicationKey: 'notif-e2e-dedup-1',
    });
    expect(dup.receipt.status).toBe('DEDUPLICATED');

    await notificationsService.send({
      userId: passengerId,
      channel: 'EMAIL',
      category: 'PAYMENT_CONFIRMED',
      title: 'Receipt Ready',
      body: 'Simulated payment receipt for 145.00 INR.',
      recipientAddress: 'kabir.alerts@yatri.in',
    });

    const unreadBefore = await request(app.getHttpServer())
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(unreadBefore.body.unreadCount).toBe(2);

    const list = await request(app.getHttpServer())
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(list.body).toHaveLength(2);
    const firstId = list.body[0].id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/notifications/${firstId}/read`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);

    const readAll = await request(app.getHttpServer())
      .post('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(readAll.body.updated).toBe(1);

    const unreadAfter = await request(app.getHttpServer())
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(unreadAfter.body.unreadCount).toBe(0);

    const diag = notificationsService.getDeliveryDiagnostics();
    expect(diag.mockEmailCount).toBe(1);
    expect(diag.simulatedNotice).toContain('simulated');
  });
});
