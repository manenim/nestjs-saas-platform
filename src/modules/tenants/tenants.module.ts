import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TenantEntity } from 'src/modules/tenants/entities/tenant.entity';
import { TenantsController } from 'src/modules/tenants/tenants.controller';
import { TenantRepository } from 'src/modules/tenants/repositories/tenant.repository';
import { TenantsService } from 'src/modules/tenants/tenants.service';

@Module({
  imports: [TypeOrmModule.forFeature([TenantEntity])],
  controllers: [TenantsController],
  providers: [TenantsService, TenantRepository],
  exports: [TenantsService, TenantRepository],
})
export class TenantsModule {}
