import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class SlidingWindowRateLimitGuard implements CanActivate {
  private readonly redis: Redis;

  constructor(private readonly configService: ConfigService) {
    this.redis = new Redis(this.configService.get<string>('redis.url', 'redis://localhost:6379'));
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | undefined>; ip: string }>();

    const tenantId = req.headers['x-tenant-id'] ?? 'anonymous-tenant';
    const userId = req.headers['x-user-id'] ?? req.ip;

    const windowMs = this.configService.get<number>('rateLimit.windowMs', 60000);
    const maxRequests = this.configService.get<number>('rateLimit.maxRequests', 100);

    const now = Date.now();
    const key = `rate-limit:${tenantId}:${userId}`;

    const minScore = now - windowMs;
    await this.redis.zremrangebyscore(key, 0, minScore);

    const count = await this.redis.zcard(key);
    if (count >= maxRequests) {
      throw new HttpException('Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    }

    await this.redis.zadd(key, now, `${now}-${Math.random()}`);
    await this.redis.pexpire(key, windowMs);

    return true;
  }
}
