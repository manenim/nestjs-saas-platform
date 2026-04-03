import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { NotificationEntity } from 'src/modules/notifications/entities/notification.entity';
import { NotificationsController } from 'src/modules/notifications/notifications.controller';
import { NotificationRepository } from 'src/modules/notifications/repositories/notification.repository';
import { NotificationsService } from 'src/modules/notifications/notifications.service';

@Module({
  imports: [TypeOrmModule.forFeature([NotificationEntity])],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationRepository],
  exports: [NotificationsService],
})
export class NotificationsModule {}
