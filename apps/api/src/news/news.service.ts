import { Injectable, NotFoundException } from '@nestjs/common';
import type { NewsItem, NewsPage, NewsQuery } from '@utka/shared';
import { Cache } from '../common/cache.js';
import { decodeCursor, encodeCursor } from '../common/cursor.js';
import type { News } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export function toNewsItem(news: News): NewsItem {
  const { id, source, url, title, summary, category, imageUrl, publishedAt } = news;
  return { id, source, url, title, summary, category, imageUrl, publishedAt: publishedAt.toISOString() };
}

@Injectable()
export class NewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: Cache,
  ) {}

  list(query: NewsQuery): Promise<NewsPage> {
    return this.cache.get(`news:${JSON.stringify(query)}`, () => this.load(query));
  }

  /** Remembers that a news item was opened; userId is null for a guest. */
  async markRead(newsId: string, userId: string | null): Promise<void> {
    await this.get(newsId);
    await this.prisma.read.create({ data: { newsId, userId } });
  }

  private async load({ source, category, q, cursor, limit }: NewsQuery): Promise<NewsPage> {
    const after = cursor ? decodeCursor(cursor) : null;
    const rows = await this.prisma.news.findMany({
      where: {
        ...(source && { source }),
        ...(category && { category }),
        // % and _ are wildcards for the database, here they are ordinary characters
        ...(q && { title: { contains: q.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' as const } }),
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
