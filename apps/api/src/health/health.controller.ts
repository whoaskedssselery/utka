import { Controller, Get, Logger, Res } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import type { Health } from '@utka/shared';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOkResponse({ description: 'Service and database are up' })
  @ApiServiceUnavailableResponse({ description: 'Database is unreachable' })
  async check(@Res({ passthrough: true }) res: Response): Promise<Health> {
    try {
      await this.prisma.ping();
      return { status: 'ok', database: 'up' };
    } catch (error) {
      this.logger.error('Database ping failed', error instanceof Error ? error.stack : String(error));
      res.status(503);
      return { status: 'error', database: 'down' };
    }
  }
}
