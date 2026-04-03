import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';

import { RequestContextService } from 'src/common/request-context.service';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  constructor(private readonly requestContextService: RequestContextService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = req.header('x-request-id') ?? randomUUID();
    const tenantId = req.header('x-tenant-id') ?? null;
    const userId = req.header('x-user-id') ?? null;

    res.setHeader('X-Request-ID', requestId);

    this.requestContextService.run(
      {
        requestId,
        tenantId,
        userId,
        tenantSchema: tenantId ? `tenant_${tenantId.replace(/-/g, '_')}` : null,
      },
      () => next(),
    );
  }
}
