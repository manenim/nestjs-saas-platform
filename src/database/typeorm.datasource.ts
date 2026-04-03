import { DataSource } from 'typeorm';

import { ApiKeyEntity } from 'src/modules/api-keys/entities/api-key.entity';
import { StripeWebhookEventEntity } from 'src/modules/billing/entities/webhook-event.entity';
import { RefreshTokenEntity } from 'src/modules/auth/entities/refresh-token.entity';
import { NotificationEntity } from 'src/modules/notifications/entities/notification.entity';
import { TenantEntity } from 'src/modules/tenants/entities/tenant.entity';
import { UserEntity } from 'src/modules/users/entities/user.entity';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [
    TenantEntity,
    UserEntity,
    RefreshTokenEntity,
    ApiKeyEntity,
    NotificationEntity,
    StripeWebhookEventEntity,
  ],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
