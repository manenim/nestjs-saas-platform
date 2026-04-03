import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { NotificationEntity } from 'src/modules/notifications/entities/notification.entity';

@Injectable()
export class NotificationRepository {
  constructor(
    @InjectRepository(NotificationEntity)
    private readonly repository: Repository<NotificationEntity>,
  ) {}

  async listByUser(tenantId: string, userId: string): Promise<NotificationEntity[]> {
    return this.repository.find({ where: { tenantId, userId }, order: { createdAt: 'DESC' } });
  }

  async createAndSave(payload: Partial<NotificationEntity>): Promise<NotificationEntity> {
    return this.repository.save(this.repository.create(payload));
  }

  async markRead(id: string): Promise<void> {
    await this.repository.update({ id }, { isRead: true });
  }

  async markAllRead(tenantId: string, userId: string): Promise<void> {
    await this.repository.update({ tenantId, userId, isRead: false }, { isRead: true });
  }
}
