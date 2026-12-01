import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { newsQuerySchema, type NewsItem, type NewsPage } from '@utka/shared';
import { createZodDto } from 'nestjs-zod';
import { MaybeUserId, OptionalAuthGuard } from '../auth/session.js';
import { NewsService } from './news.service.js';

class NewsQueryDto extends createZodDto(newsQuerySchema) {}

@ApiTags('news')
@Controller('news')
export class NewsController {
  constructor(private readonly news: NewsService) {}

  @Get()
  list(@Query() query: NewsQueryDto): Promise<NewsPage> {
    return this.news.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<NewsItem> {
    return this.news.get(id);
  }

  @Post(':id/read')
  @HttpCode(204)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @UseGuards(ThrottlerGuard, OptionalAuthGuard)
  read(@Param('id', ParseUUIDPipe) id: string, @MaybeUserId() userId: string | null): Promise<void> {
    return this.news.markRead(id, userId);
  }
}
