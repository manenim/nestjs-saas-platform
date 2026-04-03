import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { STRIPE_CLIENT } from 'src/modules/billing/constants/stripe-client.token';
import { BillingController } from 'src/modules/billing/billing.controller';
import { BillingService } from 'src/modules/billing/billing.service';
import { WebhookEventRepository } from 'src/modules/billing/repositories/webhook-event.repository';
import { TenantsService } from 'src/modules/tenants/tenants.service';

describe('Billing webhook endpoint (integration)', () => {
  let app: INestApplication;

  const storedEvents = new Set<string>();

  const stripeClientMock = {
    checkout: { sessions: { create: jest.fn() } },
    billingPortal: { sessions: { create: jest.fn() } },
    invoices: { list: jest.fn() },
    webhooks: {
      constructEvent: jest.fn().mockReturnValue({
        id: 'evt_1',
        type: 'invoice.payment_succeeded',
        data: {
          object: {
            customer: 'cus_1',
            status: 'paid',
            metadata: { tenantId: 'tenant-1' },
          },
        },
      }),
    },
  };

  const webhookRepoMock = {
    findByStripeEventId: jest.fn(async (eventId: string) =>
      storedEvents.has(eventId) ? { id: 'db-row', stripeEventId: eventId } : null,
    ),
    createProcessedEvent: jest.fn(async ({ stripeEventId }: { stripeEventId: string }) => {
      storedEvents.add(stripeEventId);
      return { id: 'db-row', stripeEventId };
    }),
  };

  const tenantsServiceMock = {
    getTenant: jest.fn(),
    updateSubscriptionByCustomer: jest.fn().mockResolvedValue(undefined),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [BillingController],
      providers: [
        BillingService,
        { provide: STRIPE_CLIENT, useValue: stripeClientMock },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('whsec_test') } },
        { provide: WebhookEventRepository, useValue: webhookRepoMock },
        { provide: TenantsService, useValue: tenantsServiceMock },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    storedEvents.clear();
    jest.clearAllMocks();
    stripeClientMock.webhooks.constructEvent.mockReturnValue({
      id: 'evt_1',
      type: 'invoice.payment_succeeded',
      data: {
        object: {
          customer: 'cus_1',
          status: 'paid',
          metadata: { tenantId: 'tenant-1' },
        },
      },
    });
  });

  it('returns idempotent false for first webhook delivery', async () => {
    const response = await request(app.getHttpServer())
      .post('/billing/webhooks')
      .set('stripe-signature', 'sig_1')
      .send({ ok: true })
      .expect(201);

    expect(response.body.idempotent).toBe(false);
    expect(tenantsServiceMock.updateSubscriptionByCustomer).toHaveBeenCalled();
  });

  it('returns idempotent true for duplicate webhook delivery', async () => {
    await request(app.getHttpServer())
      .post('/billing/webhooks')
      .set('stripe-signature', 'sig_1')
      .send({ ok: true })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/billing/webhooks')
      .set('stripe-signature', 'sig_1')
      .send({ ok: true })
      .expect(201);

    expect(response.body.idempotent).toBe(true);
  });
});
