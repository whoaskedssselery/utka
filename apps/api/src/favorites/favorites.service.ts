import { Injectable, NotFoundException } from '@nestjs/common';
import type { FavoriteIds, NewsPage, PageQuery } from '@utka/shared';
import { decodeCursor, encodeCursor } from '../common/cursor.js';
import { toNewsItem } from '../news/news.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, { cursor, limit }: PageQuery): Promise<NewsPage> {
    const after = cursor ? decodeCursor(cursor) : null;
    const rows = await this.prisma.favorite.findMany({
      where: {
        userId,
        ...(after && {
          OR: [{ createdAt: { lt: after.at } }, { createdAt: after.at, newsId: { lt: after.id } }],
        }),
      },
      include: { news: true },
      orderBy: [{ createdAt: 'desc' }, { newsId: 'desc' }],
      take: limit + 1,
    });

    const page = rows.slice(0, limit);
    const last = page.at(-1);
    return {
      items: page.map((row) => toNewsItem(row.news)),
      nextCursor: rows.length > limit && last ? encodeCursor({ at: last.createdAt, id: last.newsId }) : null,
    };
  }

  async ids(userId: string): Promise<FavoriteIds> {
    const rows = await this.prisma.favorite.findMany({ where: { userId }, select: { newsId: true } });
    return { ids: rows.map((row) => row.newsId) };
  }

  async add(userId: string, newsId: string): Promise<void> {
    const news = await this.prisma.news.findUnique({ where: { id: newsId }, select: { id: true } });
    if (!news) throw new NotFoundException('News not found');
    await this.prisma.favorite.createMany({ data: [{ userId, newsId }], skipDuplicates: true });
  }

  async remove(userId: string, newsId: string): Promise<void> {
    await this.prisma.favorite.deleteMany({ where: { userId, newsId } });
  }
}
