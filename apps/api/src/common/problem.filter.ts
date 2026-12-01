import { STATUS_CODES } from 'node:http';
import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

/** Express middleware (the body parser, for one) reports client mistakes with a 4xx `status` property. */
function statusOf(error: unknown): number {
  if (error instanceof HttpException) return error.getStatus();

  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500;
}

/** Turns every error into RFC 9457 Problem Details. */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const status = statusOf(error);

    if (status >= 500) {
      this.logger.error('Unhandled error', error instanceof Error ? error.stack : String(error));
    }

    res
      .status(status)
      .type('application/problem+json')
      .json({
        type: 'about:blank',
        title: STATUS_CODES[status] ?? 'Error',
        status,
        // internal error messages stay in the log
        ...(error instanceof HttpException && status < 500 ? { detail: error.message } : {}),
      });
  }
}
