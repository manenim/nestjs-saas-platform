import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  MongooseHealthIndicator,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';

import { RedisHealthIndicator } from 'src/modules/health/redis.health-indicator';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly mongo: MongooseHealthIndicator,
    private readonly redis: RedisHealthIndicator,
  ) {}

  @Get('health')
  @ApiOperation({ summary: 'Overall system health status' })
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('postgres'),
      () => this.redis.isHealthy('redis'),
      () => this.mongo.pingCheck('mongo'),
    ]);
  }

  @Get('health/db')
  @ApiOperation({ summary: 'PostgreSQL health status' })
  @HealthCheck()
  dbCheck() {
    return this.health.check([() => this.db.pingCheck('postgres')]);
  }

  @Get('health/redis')
  @ApiOperation({ summary: 'Redis health status' })
  @HealthCheck()
  redisCheck() {
    return this.health.check([() => this.redis.isHealthy('redis')]);
  }

  @Get('health/mongo')
  @ApiOperation({ summary: 'MongoDB health status' })
  @HealthCheck()
  mongoCheck() {
    return this.health.check([() => this.mongo.pingCheck('mongo')]);
  }

  @Get('ready')
  @ApiOperation({ summary: 'Kubernetes readiness endpoint' })
  ready() {
    return { status: 'ready' };
  }

  @Get('live')
  @ApiOperation({ summary: 'Kubernetes liveness endpoint' })
  live() {
    return { status: 'live' };
  }
}
