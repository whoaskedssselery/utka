import { Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Put, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { pageQuerySchema, type FavoriteIds, type NewsPage } from '@utka/shared';
import { createZodDto } from 'nestjs-zod';
import { AuthGuard, UserId } from '../auth/session.js';
import { FavoritesService } from './favorites.service.js';

class PageQueryDto extends createZodDto(pageQuerySchema) {}

@ApiTags('favorites')
@Controller('favorites')
@UseGuards(AuthGuard)
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  list(@UserId() userId: string, @Query() query: PageQueryDto): Promise<NewsPage> {
    return this.favorites.list(userId, query);
  }

  @Get('ids')
  ids(@UserId() userId: string): Promise<FavoriteIds> {
    return this.favorites.ids(userId);
  }

  @Put(':newsId')
  @HttpCode(204)
  add(@UserId() userId: string, @Param('newsId', ParseUUIDPipe) newsId: string): Promise<void> {
    return this.favorites.add(userId, newsId);
  }

  @Delete(':newsId')
  @HttpCode(204)
  remove(@UserId() userId: string, @Param('newsId', ParseUUIDPipe) newsId: string): Promise<void> {
    return this.favorites.remove(userId, newsId);
  }
}
