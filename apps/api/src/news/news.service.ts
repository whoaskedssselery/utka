import { Injectable, NotFoundException } from '@nestjs/common';
import type { NewsItem, NewsPage, NewsQuery } from '@utka/shared';
import { decodeCursor, encodeCursor } from '../common/cursor.js';
import type { News } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export function toNewsItem(news: News): NewsItem {
  const { id, source, url, title, summary, category, imageUrl, publishedAt } = news;
  return { id, source, url, title, summary, category, imageUrl, publishedAt: publishedAt.toISOString() };
}

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  async list({ source, category, cursor, limit }: NewsQuery): Promise<NewsPage> {
    const after = cursor ? decodeCursor(cursor) : null;
    const rows = await this.prisma.news.findMany({
      where: {
        ...(source && { source }),
        ...(category && { category }),
        ...(after && {
          OR: [{ publishedAt: { lt: after.at } }, { publishedAt: after.at, id: { lt: after.id } }],
        }),
      },
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });

    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return {
      items: items.map(toNewsItem),
      nextCursor: rows.length > limit && last ? encodeCursor({ at: last.publishedAt, id: last.id }) : null,
    };
  }

  async get(id: string): Promise<NewsItem> {
    const news = await this.prisma.news.findUnique({ where: { id } });
    if (!news) throw new NotFoundException('News not found');
    return toNewsItem(news);
  }
}
