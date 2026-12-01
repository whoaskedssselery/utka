import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

/** One line per API request. The query and the body stay out: they may hold private data. */
export function requestLog(req: Request, res: Response, next: NextFunction): void {
  const started = performance.now();
  const path = req.originalUrl.split('?')[0]!;
  if (path.startsWith('/api/')) {
    res.on('finish', () => {
      logger.log(`${req.method} ${path} ${res.statusCode} ${Math.round(performance.now() - started)}ms`);
    });
  }
  next();
}
