import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TenantEntity } from 'src/modules/tenants/entities/tenant.entity';
import { TenantsController } from 'src/modules/tenants/tenants.controller';
import { TenantRepository } from 'src/modules/tenants/repositories/tenant.repository';
import { TenantProvisioningService } from 'src/modules/tenants/services/tenant-provisioning.service';
import { TenantsService } from 'src/modules/tenants/tenants.service';

@Module({
  imports: [TypeOrmModule.forFeature([TenantEntity])],
  controllers: [TenantsController],
  providers: [TenantsService, TenantRepository, TenantProvisioningService],
  exports: [TenantsService, TenantRepository, TenantProvisioningService],
})
export class TenantsModule {}
