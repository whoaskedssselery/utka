import { Injectable } from '@nestjs/common';
import type { Leaderboard, LeaderboardQuery, Stats } from '@utka/shared';
import { Cache } from '../common/cache.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Scores are not stored: they are counted from the answers. */
@Injectable()
export class StatsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: Cache,
  ) {}

  async forUser(userId: string): Promise<Stats> {
    // A run of correct answers shares the number of mistakes made before it ("gaps and islands").
    const [row] = await this.prisma.$queryRaw<Stats[]>`
      WITH mine AS (
        SELECT is_correct,
               SUM(CASE WHEN is_correct THEN 0 ELSE 1 END) OVER (ORDER BY answered_at, id) AS mistakes
        FROM answers
        WHERE user_id = ${userId}::uuid AND answered_at IS NOT NULL
      ),
      runs AS (
        SELECT mistakes, COUNT(*) FILTER (WHERE is_correct) AS length
        FROM mine
        GROUP BY mistakes
      )
      SELECT
        (SELECT COUNT(*) FILTER (WHERE is_correct) FROM mine)::int AS score,
        (SELECT COUNT(*) FROM mine)::int AS answered,
        COALESCE((SELECT length FROM runs ORDER BY mistakes DESC LIMIT 1), 0)::int AS streak,
        COALESCE((SELECT MAX(length) FROM runs), 0)::int AS "bestStreak"
    `;
    return row!;
  }

  leaderboard(query: LeaderboardQuery): Promise<Leaderboard> {
    return this.cache.get(`leaderboard:${JSON.stringify(query)}`, () => this.count(query));
  }

  private async count({ mode, limit }: LeaderboardQuery): Promise<Leaderboard> {
    const onlyMode = mode ? Prisma.sql`AND a.mode = ${mode}::"GameMode"` : Prisma.empty;
    const items = await this.prisma.$queryRaw<Leaderboard['items']>`
      SELECT u.username,
             (COUNT(*) FILTER (WHERE a.is_correct))::int AS score,
             COUNT(*)::int AS answered
      FROM answers a
      JOIN users u ON u.id = a.user_id
      WHERE a.answered_at IS NOT NULL ${onlyMode}
      GROUP BY u.id
      HAVING COUNT(*) FILTER (WHERE a.is_correct) > 0
      ORDER BY score DESC, answered ASC, u.username
      LIMIT ${limit}
    `;
    return { items };
  }
}
