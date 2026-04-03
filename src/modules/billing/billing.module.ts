import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { STRIPE_CLIENT } from 'src/modules/billing/constants/stripe-client.token';
import { BillingController } from 'src/modules/billing/billing.controller';
import { StripeWebhookEventEntity } from 'src/modules/billing/entities/webhook-event.entity';
import { WebhookEventRepository } from 'src/modules/billing/repositories/webhook-event.repository';
import { BillingService } from 'src/modules/billing/billing.service';
import { TenantsModule } from 'src/modules/tenants/tenants.module';

@Module({
  imports: [TenantsModule, TypeOrmModule.forFeature([StripeWebhookEventEntity])],
  controllers: [BillingController],
  providers: [
    {
      provide: STRIPE_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const StripeSdk = require('stripe') as new (
          secretKey: string,
          options: { apiVersion: string },
        ) => unknown;

        return new StripeSdk(configService.get<string>('stripe.secretKey', '') || '', {
          apiVersion: '2024-09-30.acacia',
        });
      },
    },
    BillingService,
    WebhookEventRepository,
  ],
})
export class BillingModule {}
