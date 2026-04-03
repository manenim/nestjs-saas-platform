import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { SubscriptionPlan } from 'src/common/constants/plans';
import { STRIPE_CLIENT } from 'src/modules/billing/constants/stripe-client.token';
import { BillingPortalDto, CheckoutDto } from 'src/modules/billing/dto/billing.dto';
import { WebhookEventRepository } from 'src/modules/billing/repositories/webhook-event.repository';
import { TenantsService } from 'src/modules/tenants/tenants.service';

interface StripeCheckoutSessionResult {
  id: string;
  url: string | null;
}

interface StripeInvoiceResult {
  id: string;
  amount_due: number;
  amount_paid: number;
  status: string | null;
  hosted_invoice_url: string | null;
  created: number;
}

interface StripeBillingPortalSessionResult {
  url: string;
}

interface StripeWebhookEventResult {
  id: string;
  type: string;
  data: {
    object: {
      id?: string;
      status?: string;
      customer?: string;
      metadata?: {
        tenantId?: string;
        plan?: SubscriptionPlan;
      };
    };
  };
}

interface StripeClient {
  checkout: {
    sessions: {
      create(payload: Record<string, unknown>): Promise<StripeCheckoutSessionResult>;
    };
  };
  billingPortal: {
    sessions: {
      create(payload: Record<string, unknown>): Promise<StripeBillingPortalSessionResult>;
    };
  };
  invoices: {
    list(payload: Record<string, unknown>): Promise<{ data: StripeInvoiceResult[] }>;
  };
  webhooks: {
    constructEvent(rawBody: Buffer, signature: string, secret: string): StripeWebhookEventResult;
  };
}

type StripeConstructor = new (secretKey: string, options: { apiVersion: string }) => StripeClient;

@Injectable()
export class BillingService {
  constructor(
    @Inject(STRIPE_CLIENT)
    private readonly stripe: StripeClient,
    private readonly configService: ConfigService,
    private readonly tenantsService: TenantsService,
    private readonly webhookEventRepository: WebhookEventRepository,
  ) {}

  /** Returns available subscription plans and mapped Stripe price ids. */
  getPlans() {
    return [
      { plan: SubscriptionPlan.FREE, limits: { users: 5, apiRequestsPerMinute: 100 } },
      {
        plan: SubscriptionPlan.STARTER,
        priceId: this.configService.get<string>('stripe.starterPriceId'),
        limits: { users: 25, apiRequestsPerMinute: 300 },
      },
      {
        plan: SubscriptionPlan.PRO,
        priceId: this.configService.get<string>('stripe.proPriceId'),
        limits: { users: 100, apiRequestsPerMinute: 1000 },
      },
      {
        plan: SubscriptionPlan.ENTERPRISE,
        priceId: this.configService.get<string>('stripe.enterprisePriceId'),
        limits: { users: 1000, apiRequestsPerMinute: 5000 },
      },
    ];
  }

  /** Creates a Stripe checkout session for the tenant. */
  async createCheckoutSession(tenantId: string, dto: CheckoutDto) {
    const tenant = await this.tenantsService.getTenant(tenantId);
    const planConfig = this.getPlans().find((plan) => plan.plan === dto.plan);

    if (!planConfig || !('priceId' in planConfig) || !planConfig.priceId) {
      throw new BadRequestException('Selected plan is not billable');
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: tenant.stripeCustomerId ?? undefined,
      line_items: [{ price: planConfig.priceId, quantity: 1 }],
      success_url: `${this.configService.get<string>('app.url')}/billing/success`,
      cancel_url: `${this.configService.get<string>('app.url')}/billing/cancel`,
      metadata: { tenantId, plan: dto.plan },
    });

    return { url: session.url, id: session.id };
  }

  /** Creates billing portal session for customer self-service. */
  async createBillingPortal(tenantId: string, dto: BillingPortalDto) {
    const tenant = await this.tenantsService.getTenant(tenantId);
    if (!tenant.stripeCustomerId) {
      throw new BadRequestException('Stripe customer not configured for tenant');
    }

    const portal = await this.stripe.billingPortal.sessions.create({
      customer: tenant.stripeCustomerId,
      return_url: dto.returnUrl ?? `${this.configService.get<string>('app.url')}/settings/billing`,
    });

    return { url: portal.url };
  }

  /** Returns current tenant subscription metadata. */
  async getCurrentSubscription(tenantId: string) {
    const tenant = await this.tenantsService.getTenant(tenantId);
    return {
      status: tenant.subscriptionStatus,
      plan: tenant.subscriptionPlan,
      stripeSubscriptionId: tenant.stripeSubscriptionId,
    };
  }

  /** Returns invoice listing from Stripe. */
  async listInvoices(tenantId: string) {
    const tenant = await this.tenantsService.getTenant(tenantId);
    if (!tenant.stripeCustomerId) {
      return [];
    }

    const invoices = await this.stripe.invoices.list({
      customer: tenant.stripeCustomerId,
      limit: 20,
    });
    return invoices.data.map((invoice: StripeInvoiceResult) => ({
      id: invoice.id,
      amountDue: invoice.amount_due,
      amountPaid: invoice.amount_paid,
      status: invoice.status,
      hostedInvoiceUrl: invoice.hosted_invoice_url,
      created: invoice.created,
    }));
  }

  /** Validates Stripe webhook signature and dispatches events. */
  async handleWebhook(rawBody: Buffer, signature: string) {
    const event = this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      this.configService.get<string>('stripe.webhookSecret', ''),
    );

    const existing = await this.webhookEventRepository.findByStripeEventId(event.id);
    if (existing) {
      return { received: true, type: event.type, idempotent: true };
    }

    await this.processWebhookEvent(event);

    await this.webhookEventRepository.createProcessedEvent({
      stripeEventId: event.id,
      eventType: event.type,
      tenantId: event.data.object.metadata?.tenantId ?? null,
    });

    return { received: true, type: event.type, idempotent: false };
  }

  private async processWebhookEvent(event: StripeWebhookEventResult): Promise<void> {
    const customerId = event.data.object.customer;
    const subscriptionId = event.data.object.id;
    const status = event.data.object.status;
    const plan = event.data.object.metadata?.plan;

    if (!customerId || !status) {
      return;
    }

    if (
      event.type === 'customer.subscription.created' ||
      event.type === 'customer.subscription.updated'
    ) {
      await this.tenantsService.updateSubscriptionByCustomer(customerId, {
        subscriptionStatus: status,
        subscriptionPlan: plan,
        stripeSubscriptionId: subscriptionId ?? null,
      });
      return;
    }

    if (event.type === 'customer.subscription.deleted') {
      await this.tenantsService.updateSubscriptionByCustomer(customerId, {
        subscriptionStatus: SubscriptionPlan.FREE,
        subscriptionPlan: SubscriptionPlan.FREE,
        stripeSubscriptionId: null,
      });
      return;
    }

    if (event.type === 'invoice.payment_succeeded') {
      await this.tenantsService.updateSubscriptionByCustomer(customerId, {
        subscriptionStatus: 'ACTIVE',
      });
      return;
    }

    if (event.type === 'invoice.payment_failed') {
      await this.tenantsService.updateSubscriptionByCustomer(customerId, {
        subscriptionStatus: 'PAST_DUE',
      });
    }
  }
}
