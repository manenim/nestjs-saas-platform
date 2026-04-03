import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ApiKeyEntity } from 'src/modules/api-keys/entities/api-key.entity';

@Injectable()
export class ApiKeyRepository {
  constructor(
    @InjectRepository(ApiKeyEntity) private readonly repository: Repository<ApiKeyEntity>,
  ) {}

  async listByTenant(tenantId: string): Promise<ApiKeyEntity[]> {
    return this.repository.find({ where: { tenantId, isActive: true } });
  }

  async createAndSave(payload: Partial<ApiKeyEntity>): Promise<ApiKeyEntity> {
    return this.repository.save(this.repository.create(payload));
  }

  async deactivate(id: string): Promise<void> {
    await this.repository.update({ id }, { isActive: false });
  }
}
