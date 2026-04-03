import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { TenantEntity } from 'src/modules/tenants/entities/tenant.entity';

@Injectable()
export class TenantRepository {
  constructor(
    @InjectRepository(TenantEntity) private readonly repository: Repository<TenantEntity>,
  ) {}

  async createAndSave(payload: Partial<TenantEntity>): Promise<TenantEntity> {
    return this.repository.save(this.repository.create(payload));
  }

  async findBySlug(slug: string): Promise<TenantEntity | null> {
    return this.repository.findOne({ where: { slug } });
  }

  async findById(id: string): Promise<TenantEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByStripeCustomerId(stripeCustomerId: string): Promise<TenantEntity | null> {
    return this.repository.findOne({ where: { stripeCustomerId } });
  }

  async updateById(id: string, updates: Partial<TenantEntity>): Promise<void> {
    await this.repository.update({ id }, updates);
  }

  async updateByStripeCustomerId(
    stripeCustomerId: string,
    updates: Partial<TenantEntity>,
  ): Promise<void> {
    await this.repository.update({ stripeCustomerId }, updates);
  }
}
