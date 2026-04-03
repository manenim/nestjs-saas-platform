import { Injectable } from '@nestjs/common';
import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

import { CreateApiKeyDto } from 'src/modules/api-keys/dto/create-api-key.dto';
import { ApiKeyRepository } from 'src/modules/api-keys/repositories/api-key.repository';

@Injectable()
export class ApiKeysService {
  constructor(private readonly apiKeyRepository: ApiKeyRepository) {}

  /** Lists API keys. */
  async list(tenantId: string) {
    return this.apiKeyRepository.listByTenant(tenantId);
  }

  /** Creates an API key and returns plaintext once. */
  async create(tenantId: string, dto: CreateApiKeyDto) {
    const plaintext = `sk_${randomBytes(24).toString('hex')}`;
    const keyHash = await bcrypt.hash(plaintext, 10);
    const row = await this.apiKeyRepository.createAndSave({
      tenantId,
      name: dto.name,
      keyHash,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      isActive: true,
    });

    return { id: row.id, name: row.name, apiKey: plaintext };
  }

  /** Revokes an API key. */
  async remove(id: string): Promise<void> {
    await this.apiKeyRepository.deactivate(id);
  }
}
