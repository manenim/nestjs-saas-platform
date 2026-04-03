import { Body, Controller, Delete, Get, Headers, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CreateTenantDto } from 'src/modules/tenants/dto/create-tenant.dto';
import { UpdateTenantDto } from 'src/modules/tenants/dto/update-tenant.dto';
import { TenantsService } from 'src/modules/tenants/tenants.service';

@ApiTags('tenants')
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @ApiOperation({ summary: 'Create tenant (public)' })
  create(@Body() dto: CreateTenantDto) {
    return this.tenantsService.createTenant(dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current tenant' })
  me(@Headers('x-tenant-id') tenantId: string) {
    return this.tenantsService.getTenant(tenantId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update tenant settings' })
  update(@Headers('x-tenant-id') tenantId: string, @Body() dto: UpdateTenantDto) {
    return this.tenantsService.updateTenant(tenantId, dto);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Soft delete tenant' })
  remove(@Headers('x-tenant-id') tenantId: string) {
    return this.tenantsService.deactivateTenant(tenantId);
  }
}
