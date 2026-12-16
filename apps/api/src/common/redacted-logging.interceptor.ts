import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { redactSensitiveObject } from '@yatri/utils';

export function buildRedactedRequestLog(input: {
  method: string;
  url: string;
  statusCode: number;
  durationMs: number;
  requestId?: string;
  body?: unknown;
}) {
  return {
    method: input.method,
    url: input.url,
    statusCode: input.statusCode,
    durationMs: input.durationMs,
    requestId: input.requestId ?? 'none',
    body: input.body ? redactSensitiveObject(input.body) : undefined,
  };
}

@Injectable()
export class RedactedLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RedactedLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const startedAt = Date.now();
    const requestIdHeader = req.headers['x-request-id'];
    const requestId = Array.isArray(requestIdHeader) ? requestIdHeader[0] : requestIdHeader;

    return next.handle().pipe(
      tap(() => {
        if (process.env.NODE_ENV === 'test') {
          return;
        }
        const entry = buildRedactedRequestLog({
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
          durationMs: Date.now() - startedAt,
          requestId,
          body: req.body,
        });
        this.logger.log(JSON.stringify(entry));
      }),
    );
  }
}
