import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AnswerResult, GameMode, Question } from '@utka/shared';
import type { Answer } from '../generated/prisma/client.js';
import { toNewsItem } from '../news/news.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { makeQuestion, RANDOM, type Random } from './questions.js';
import { StatsService } from './stats.service.js';

/** How many of the freshest unused items a question is picked from. */
const POOL = 300;

function toQuestion({ id, mode, shownTitle, options }: Answer): Question {
  // only rows of a mode the visitor asked for get here, never a retired one
  return { id, mode: mode as GameMode, title: shownTitle, options: options as string[] };
}

@Injectable()
export class GameService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stats: StatsService,
    @Inject(RANDOM) private readonly random: Random,
  ) {}

  /** The pending question of this mode, or a new one. */
  async question(userId: string, mode: GameMode): Promise<Question> {
    return this.prisma.$transaction(async (tx) => {
      // parallel requests of one player must not produce two pending questions
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:${mode}`}))`;

      const pending = await tx.answer.findFirst({ where: { userId, mode, answeredAt: null } });
      if (pending) return toQuestion(pending);

      const pool = await tx.news.findMany({
        where: { answers: { none: { userId, mode } } },
        orderBy: { publishedAt: 'desc' },
        take: POOL,
        select: { id: true, source: true, category: true, title: true },
      });

      // wrong endings come from all of these, also from items already turned down as questions
      const others = [...pool];
      while (pool.length) {
        const [news] = pool.splice(Math.floor(this.random() * pool.length), 1);
        const made = makeQuestion(mode, news!, this.random, others);
        if (!made) continue;

        const { title, options, correctAnswer } = made;
        return toQuestion(
          await tx.answer.create({
            data: { userId, newsId: news!.id, mode, shownTitle: title, options, correctAnswer },
          }),
        );
      }
      throw new NotFoundException('No questions left, new news will come soon');
    });
  }

  async answer(userId: string, id: string, answer: string): Promise<AnswerResult> {
    const row = await this.prisma.answer.findFirst({ where: { id, userId }, include: { news: true } });
    if (!row) throw new NotFoundException('Question not found');
    if (!(row.options as string[]).includes(answer)) throw new BadRequestException('Not one of the options');

    const correct = answer === row.correctAnswer;
    // the condition on answeredAt lets only the first of two parallel answers through
    const { count } = await this.prisma.answer.updateMany({
      where: { id, answeredAt: null },
      data: { userAnswer: answer, isCorrect: correct, answeredAt: new Date() },
    });
    if (!count) throw new ConflictException('Already answered');

    return {
      correct,
      correctAnswer: row.correctAnswer,
      news: toNewsItem(row.news),
      stats: await this.stats.forUser(userId),
    };
  }
}
