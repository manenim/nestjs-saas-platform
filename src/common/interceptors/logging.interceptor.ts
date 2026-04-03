import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable, tap } from 'rxjs';

import { RequestContextService } from 'src/common/request-context.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  constructor(private readonly requestContext: RequestContextService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const startedAt = Date.now();
    const current = this.requestContext.get();

    return next.handle().pipe(
      tap(() => {
        const latencyMs = Date.now() - startedAt;
        this.logger.log(
          JSON.stringify({
            requestId: current?.requestId,
            tenantId: current?.tenantId,
            userId: current?.userId,
            method: request.method,
            path: request.url,
            latencyMs,
          }),
        );
      }),
    );
  }
}
