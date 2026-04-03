import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { SubscriptionPlan } from 'src/common/constants/plans';
import { BillingPortalDto, CheckoutDto } from 'src/modules/billing/dto/billing.dto';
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
  type: string;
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
  private readonly stripe: StripeClient;

  constructor(
    private readonly configService: ConfigService,
    private readonly tenantsService: TenantsService,
  ) {
    const StripeSdk = require('stripe') as StripeConstructor;
    this.stripe = new StripeSdk(this.configService.get<string>('stripe.secretKey', '') || '', {
      apiVersion: '2024-09-30.acacia',
    });
  }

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

    const invoices = await this.stripe.invoices.list({ customer: tenant.stripeCustomerId, limit: 20 });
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
  handleWebhook(rawBody: Buffer, signature: string) {
    const event = this.stripe.webhooks.constructEvent(
      rawBody,
      signature,
      this.configService.get<string>('stripe.webhookSecret', ''),
    );

    return { received: true, type: event.type };
  }
}
