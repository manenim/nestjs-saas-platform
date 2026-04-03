import { Body, Controller, Get, Headers, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { BillingPortalDto, CheckoutDto } from 'src/modules/billing/dto/billing.dto';
import { BillingService } from 'src/modules/billing/billing.service';

@ApiTags('billing')
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('plans')
  @ApiOperation({ summary: 'List billing plans' })
  plans() {
    return this.billingService.getPlans();
  }

  @Post('checkout')
  @ApiOperation({ summary: 'Create checkout session' })
  checkout(@Headers('x-tenant-id') tenantId: string, @Body() dto: CheckoutDto) {
    return this.billingService.createCheckoutSession(tenantId, dto);
  }

  @Post('portal')
  @ApiOperation({ summary: 'Create billing portal session' })
  portal(@Headers('x-tenant-id') tenantId: string, @Body() dto: BillingPortalDto) {
    return this.billingService.createBillingPortal(tenantId, dto);
  }

  @Get('subscription')
  @ApiOperation({ summary: 'Get current subscription' })
  subscription(@Headers('x-tenant-id') tenantId: string) {
    return this.billingService.getCurrentSubscription(tenantId);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'List invoices' })
  invoices(@Headers('x-tenant-id') tenantId: string) {
    return this.billingService.listInvoices(tenantId);
  }

  @Post('webhooks')
  @ApiOperation({ summary: 'Stripe webhook receiver' })
  async webhook(@Req() request: Request, @Headers('stripe-signature') signature: string) {
    const raw = Buffer.isBuffer(request.body)
      ? request.body
      : Buffer.from(JSON.stringify(request.body ?? {}));
    return this.billingService.handleWebhook(raw, signature);
  }
}
