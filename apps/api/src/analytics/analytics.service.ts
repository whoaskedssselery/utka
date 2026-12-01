import { Injectable } from '@nestjs/common';
import { GAME_MODES, type Analytics } from '@utka/shared';
import { Cache } from '../common/cache.js';
import { Prisma } from '../generated/prisma/client.js';
import { toNewsItem } from '../news/news.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const TOP = 10;

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: Cache,
  ) {}

  summary(): Promise<Analytics> {
    return this.cache.get('analytics', () => this.load());
  }

  private async load(): Promise<Analytics> {
    const db = this.prisma;
    const [news, users, favorites, reads, answers] = await Promise.all([
      db.news.count(),
      db.user.count(),
      db.favorite.count(),
      db.read.count(),
      db.answer.count({ where: { answeredAt: { not: null } } }),
    ]);

    const bySource = await db.$queryRaw<Analytics['bySource']>`
      SELECT n.source::text AS source, COUNT(DISTINCT n.id)::int AS news, COUNT(r.id)::int AS reads
      FROM news n LEFT JOIN reads r ON r.news_id = n.id
      GROUP BY n.source ORDER BY news DESC`;

    const byCategory = await db.$queryRaw<Analytics['byCategory']>`
      SELECT n.category::text AS category, COUNT(DISTINCT n.id)::int AS news, COUNT(r.id)::int AS reads
      FROM news n LEFT JOIN reads r ON r.news_id = n.id
      GROUP BY n.category ORDER BY news DESC`;

    const accuracy = await db.$queryRaw<Analytics['accuracy']>`
      SELECT mode::text AS mode, COUNT(*)::int AS answered, (COUNT(*) FILTER (WHERE is_correct))::int AS correct
      FROM answers WHERE answered_at IS NOT NULL AND mode::text IN (${Prisma.join([...GAME_MODES])})
      GROUP BY mode ORDER BY mode`;

    const top = await db.read.groupBy({
      by: ['newsId'],
      _count: { newsId: true },
      orderBy: [{ _count: { newsId: 'desc' } }, { newsId: 'asc' }],
      take: TOP,
    });
    const found = await db.news.findMany({ where: { id: { in: top.map((t) => t.newsId) } } });
    const byId = new Map(found.map((n) => [n.id, n]));
    const topRead = top.flatMap((t) => {
      const item = byId.get(t.newsId);
      return item ? [{ news: toNewsItem(item), reads: t._count.newsId }] : [];
    });

    return { totals: { news, users, favorites, reads, answers }, bySource, byCategory, topRead, accuracy };
  }
}
