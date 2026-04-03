import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import { CreateTenantDto } from 'src/modules/tenants/dto/create-tenant.dto';
import { UpdateTenantDto } from 'src/modules/tenants/dto/update-tenant.dto';
import { SubscriptionPlan } from 'src/common/constants/plans';
import { TenantRepository } from 'src/modules/tenants/repositories/tenant.repository';
import { TenantProvisioningService } from 'src/modules/tenants/services/tenant-provisioning.service';

@Injectable()
export class TenantsService {
  constructor(
    private readonly tenantRepository: TenantRepository,
    private readonly tenantProvisioningService: TenantProvisioningService,
  ) {}

  /** Creates a tenant and provisions schema. */
  async createTenant(dto: CreateTenantDto) {
    const existing = await this.tenantRepository.findBySlug(dto.slug);
    if (existing) throw new BadRequestException('Tenant slug already exists');

    const schemaName = `tenant_${dto.slug.replace(/-/g, '_')}`;
    await this.tenantProvisioningService.provisionTenantInfrastructure(schemaName);

    return this.tenantRepository.createAndSave({
      name: dto.name,
      slug: dto.slug,
      schemaName,
      subscriptionStatus: SubscriptionPlan.FREE,
      subscriptionPlan: SubscriptionPlan.FREE,
      isActive: true,
    });
  }

  /** Returns tenant by id. */
  async getTenant(id: string) {
    const tenant = await this.tenantRepository.findById(id);
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  /** Updates tenant settings. */
  async updateTenant(id: string, dto: UpdateTenantDto) {
    await this.tenantRepository.updateById(id, dto);
    return this.getTenant(id);
  }

  /** Soft deletes tenant. */
  async deactivateTenant(id: string): Promise<void> {
    await this.tenantRepository.updateById(id, { isActive: false });
  }

  /** Updates tenant subscription state by stripe customer id. */
  async updateSubscriptionByCustomer(
    stripeCustomerId: string,
    updates: {
      subscriptionStatus: string;
      subscriptionPlan?: SubscriptionPlan;
      stripeSubscriptionId?: string | null;
    },
  ): Promise<void> {
    const tenant = await this.tenantRepository.findByStripeCustomerId(stripeCustomerId);
    if (!tenant) {
      return;
    }

    await this.tenantRepository.updateByStripeCustomerId(stripeCustomerId, {
      subscriptionStatus: updates.subscriptionStatus,
      subscriptionPlan: updates.subscriptionPlan ?? tenant.subscriptionPlan,
      stripeSubscriptionId:
        updates.stripeSubscriptionId === undefined
          ? tenant.stripeSubscriptionId
          : updates.stripeSubscriptionId,
    });
  }
}
