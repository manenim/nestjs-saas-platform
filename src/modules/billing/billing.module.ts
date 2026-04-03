import { Module } from '@nestjs/common';

import { BillingController } from 'src/modules/billing/billing.controller';
import { BillingService } from 'src/modules/billing/billing.service';
import { TenantsModule } from 'src/modules/tenants/tenants.module';

@Module({
  imports: [TenantsModule],
  controllers: [BillingController],
  providers: [BillingService],
})
export class BillingModule {}
