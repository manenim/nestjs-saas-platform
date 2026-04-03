import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

import { RequestContextService } from 'src/common/request-context.service';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(private readonly contextService: RequestContextService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse = isHttpException ? exception.getResponse() : null;

    this.logger.error(
      JSON.stringify({
        requestId: this.contextService.get()?.requestId,
        status,
        path: request.url,
        error: isHttpException ? exception.message : 'Internal server error',
      }),
    );

    response.status(status).json({
      data: null,
      meta: {
        timestamp: new Date().toISOString(),
        path: request.url,
      },
      error: {
        code: status,
        message:
          typeof exceptionResponse === 'object' &&
          exceptionResponse &&
          'message' in exceptionResponse
            ? (exceptionResponse.message as string)
            : isHttpException
              ? exception.message
              : 'An unexpected error occurred',
      },
    });
  }
}
