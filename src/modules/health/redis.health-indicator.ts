import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult } from '@nestjs/terminus';
import Redis from 'ioredis';

@Injectable()
export class RedisHealthIndicator extends HealthIndicator {
  private readonly client = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    await this.client.ping();

    return this.getStatus(key, true);
  }
}
