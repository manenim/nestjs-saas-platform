import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import appConfig from 'src/config/app.config';
import databaseConfig from 'src/config/database.config';
import redisConfig from 'src/config/redis.config';
import stripeConfig from 'src/config/stripe.config';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { SlidingWindowRateLimitGuard } from 'src/common/guards/sliding-window-rate-limit.guard';
import { LoggingInterceptor } from 'src/common/interceptors/logging.interceptor';
import { ResponseInterceptor } from 'src/common/interceptors/response.interceptor';
import { RequestContextMiddleware } from 'src/common/middleware/request-context.middleware';
import { RequestContextService } from 'src/common/request-context.service';
import { ApiKeysModule } from 'src/modules/api-keys/api-keys.module';
import { AuditModule } from 'src/modules/audit/audit.module';
import { AuthModule } from 'src/modules/auth/auth.module';
import { BillingModule } from 'src/modules/billing/billing.module';
import { HealthModule } from 'src/modules/health/health.module';
import { NotificationsModule } from 'src/modules/notifications/notifications.module';
import { RbacModule } from 'src/modules/rbac/rbac.module';
import { SubscriptionsModule } from 'src/modules/subscriptions/subscriptions.module';
import { TenantsModule } from 'src/modules/tenants/tenants.module';
import { UsersModule } from 'src/modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig, stripeConfig],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get<string>('database.url', ''),
        autoLoadEntities: true,
        synchronize: false,
        logging: false,
      }),
    }),
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: process.env.MONGODB_URL ?? 'mongodb://localhost:27017/saas_audit',
      }),
    }),
    HealthModule,
    TenantsModule,
    UsersModule,
    AuthModule,
    SubscriptionsModule,
    BillingModule,
    RbacModule,
    NotificationsModule,
    AuditModule,
    ApiKeysModule,
  ],
  providers: [
    RequestContextService,
    LoggingInterceptor,
    ResponseInterceptor,
    {
      provide: APP_GUARD,
      useClass: SlidingWindowRateLimitGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
