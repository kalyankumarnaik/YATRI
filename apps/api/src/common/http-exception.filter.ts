import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { redactSensitiveObject } from '@yatri/utils';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const rawResponse =
      exception instanceof HttpException ? exception.getResponse() : 'Internal server error';

    const payload =
      typeof rawResponse === 'object' && rawResponse !== null
        ? (rawResponse as Record<string, unknown>)
        : { message: String(rawResponse) };

    if (status >= 500) {
      this.logger.error(`${req.method} ${req.url} -> ${status}`, redactSensitiveObject(payload));
    }

    res.status(status).json({
      statusCode: status,
      code: String(payload.code ?? (status >= 500 ? 'INTERNAL_ERROR' : 'HTTP_ERROR')),
      message: String(payload.message ?? 'Request failed'),
      details: payload.details,
      path: req.url,
      timestamp: new Date().toISOString(),
    });
  }
}
