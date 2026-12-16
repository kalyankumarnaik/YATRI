import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../main';
import { AuthService } from '../modules/auth/auth.service';

describe('Support Desk Tickets, Internal Notes Redaction & Escalation (e2e)', () => {
  let app: INestApplication;
  let passengerToken: string;
  let agentToken: string;
  let otherPassengerToken: string;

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
        fullName: 'Pooja Customer',
        email: 'pooja.supp@yatri.in',
        phone: '+919876541011',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    passengerToken = pReg.body.accessToken as string;

    const oReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Other Customer',
        email: 'other.supp@yatri.in',
        phone: '+919876541012',
        password: 'YatriPass123',
        acceptedTerms: true,
      })
      .expect(201);
    otherPassengerToken = oReg.body.accessToken as string;

    const authService = app.get(AuthService);
    const agentReg = await authService.register({
      fullName: 'Arun SupportAgent',
      email: 'arun.agent@yatri.in',
      phone: '+919876541013',
      password: 'YatriPass123',
      role: 'SUPPORT_AGENT',
    });
    agentToken = agentReg.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('masks requester email, hides internal agent notes from customers, and supports escalation', async () => {
    const ticket = await request(app.getHttpServer())
      .post('/api/v1/support/tickets')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        category: 'LOST_ITEM',
        priority: 'HIGH',
        subject: 'Left laptop backpack in EV cab',
        description: 'Driver dropped me at Indiranagar 100ft Rd; bag left on rear seat.',
      })
      .expect(201);

    const ticketId = ticket.body.id as string;
    expect(ticket.body.requesterEmailMasked).toBe('p***@yatri.in');

    // Other passengers cannot inspect someone else's ticket
    await request(app.getHttpServer())
      .get(`/api/v1/support/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${otherPassengerToken}`)
      .expect(403);

    // Support Agent assigns and adds both an internal note and a public reply
    await request(app.getHttpServer())
      .post(`/api/v1/support/tickets/${ticketId}/assign`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({})
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/support/tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ body: 'Internal agent check: pinged captain phone safely', isInternalNote: true })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/support/tickets/${ticketId}/messages`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        body: 'We have contacted your captain and are verifying item location.',
        isInternalNote: false,
      })
      .expect(200);

    // Customer view MUST redact internal agent notes
    const passengerView = await request(app.getHttpServer())
      .get(`/api/v1/support/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${passengerToken}`)
      .expect(200);
    expect(passengerView.body.messages).toHaveLength(1);
    expect(passengerView.body.messages[0].isInternalNote).toBe(false);

    // Agent escalates and sees analytics
    const escalated = await request(app.getHttpServer())
      .post(`/api/v1/support/tickets/${ticketId}/escalate`)
      .set('Authorization', `Bearer ${agentToken}`)
      .send({ reason: 'Requires urgent captain hub return coordination' })
      .expect(200);
    expect(escalated.body.status).toBe('ESCALATED');
    expect(escalated.body.priority).toBe('URGENT');

    const analytics = await request(app.getHttpServer())
      .get('/api/v1/support/analytics')
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(200);
    expect(analytics.body.escalatedTickets).toBeGreaterThanOrEqual(1);
  });
});
