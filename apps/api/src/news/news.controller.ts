import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { newsQuerySchema, type NewsItem, type NewsPage } from '@utka/shared';
import { createZodDto } from 'nestjs-zod';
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
}
