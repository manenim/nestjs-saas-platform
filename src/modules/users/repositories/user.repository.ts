import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserEntity } from 'src/modules/users/entities/user.entity';

@Injectable()
export class UserRepository {
  constructor(@InjectRepository(UserEntity) private readonly repository: Repository<UserEntity>) {}

  async createAndSave(payload: Partial<UserEntity>): Promise<UserEntity> {
    return this.repository.save(this.repository.create(payload));
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.repository.findOne({ where: { email } });
  }

  async findById(id: string): Promise<UserEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async listByTenant(tenantId: string): Promise<UserEntity[]> {
    return this.repository.find({ where: { tenantId } });
  }

  async updateById(id: string, updates: Partial<UserEntity>): Promise<void> {
    await this.repository.update({ id }, updates);
  }

  async removeById(id: string): Promise<void> {
    await this.repository.delete({ id });
  }
}
