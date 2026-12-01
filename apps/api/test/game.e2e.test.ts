import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GameService } from '../src/game/game.service.js';
import { startTestApp } from './app.js';

describe('game API', () => {
  let ctx: Awaited<ReturnType<typeof startTestApp>>;

  const signUp = async (username: string) => {
    const agent = request.agent(ctx.http());
    await agent.post('/api/v1/auth/register').send({ username, password: 'long-enough' }).expect(201);
    return agent;
  };
  type Agent = Awaited<ReturnType<typeof signUp>>;
  const ask = (agent: Agent, mode = 'category') => agent.post('/api/v1/game/questions').send({ mode });
  const reply = (agent: Agent, id: string, answer: string) =>
    agent.post(`/api/v1/game/questions/${id}/answer`).send({ answer });

  /** Every seeded item is about the economy, so 'economy' is right and any other option is wrong. */
  const play = async (agent: Agent, right: boolean) => {
    const q = (await ask(agent).expect(200)).body;
    const answer = right ? 'economy' : q.options.find((o: string) => o !== 'economy');
    return (await reply(agent, q.id, answer).expect(200)).body;
  };

  beforeAll(async () => {
    ctx = await startTestApp();
    await ctx.prisma.news.createMany({
      data: [1, 2, 3, 4, 5, 6].map((n) => ({
        source: 'tass' as const,
        category: 'economy' as const,
        url: `https://example.com/${n}`,
        title: `Новость номер ${n}`,
        publishedAt: new Date(Date.UTC(2026, 11, 1, n)),
      })),
    });
  });
  afterAll(async () => ctx.app.close());

  it('requires a session to play', async () => {
    await request(ctx.http()).post('/api/v1/game/questions').send({ mode: 'category' }).expect(401);
    await request(ctx.http()).get('/api/v1/game/stats').expect(401);
  });

  it('hides everything that would give the answer away', async () => {
    const res = await ask(await signUp('peek')).expect(200);

    expect(Object.keys(res.body).sort()).toEqual(['id', 'mode', 'options', 'title']);
  });

  it('repeats the pending question instead of letting it be skipped', async () => {
    const agent = await signUp('skipper');
    const [a, b] = await Promise.all([ask(agent), ask(agent)]);
    const c = await ask(agent);

    expect(new Set([a.body.id, b.body.id, c.body.id]).size).toBe(1);
  });

  it('scores answers, counts streaks and reveals the news', async () => {
    const agent = await signUp('streaker');
    await play(agent, true);
    await play(agent, true);
    await play(agent, false);
    const last = await play(agent, true);

    expect(last.correct).toBe(true);
    expect(last.news.url).toMatch(/^https:\/\/example\.com\//);
    expect(last.stats).toEqual({ score: 3, answered: 4, streak: 1, bestStreak: 2 });
    expect((await agent.get('/api/v1/game/stats')).body).toEqual(last.stats);
  });

  it('accepts one answer only, from its owner, among the options', async () => {
    const owner = await signUp('owner');
    const stranger = await signUp('stranger');
    const q = (await ask(owner)).body;

    await reply(stranger, q.id, 'economy').expect(404);
    await reply(owner, q.id, 'bbc').expect(400);
    await reply(owner, q.id, 'economy').expect(200);
    await reply(owner, q.id, 'economy').expect(409);
  });

  it('does not repeat news and says when they run out', async () => {
    const agent = await signUp('finisher');
    const urls = new Set<string>();
    for (let i = 0; i < 6; i++) urls.add((await play(agent, true)).news.url);

    expect(urls.size).toBe(6);
    await ask(agent).expect(404);
    await ask(agent, 'fake').expect(200);
  });

  it('ranks players, leaving out those without points', async () => {
    const res = await request(ctx.http()).get('/api/v1/game/leaderboard?limit=3').expect(200);

    expect(res.body.items).toEqual([
      { username: 'finisher', score: 6, answered: 6 },
      { username: 'streaker', score: 3, answered: 4 },
      { username: 'owner', score: 1, answered: 1 },
    ]);
    expect((await request(ctx.http()).get('/api/v1/game/leaderboard?mode=fake')).body.items).toEqual([]);
    await request(ctx.http()).get("/api/v1/game/leaderboard?mode=x'--").expect(400);
  });

  it('plays «finish the headline» with whole endings as answers', async () => {
    // only the oldest of these can be cut; the newer ones are there to lend their endings
    const titles = ['Институт получил большую награду за смелость', 'Награда за открытие', 'Штраф за утечку данных'];
    await ctx.prisma.news.createMany({
      data: titles.map((title, n) => ({
        source: 'rbc' as const,
        category: 'science' as const,
        url: `https://example.com/ending-${n}`,
        title,
        publishedAt: new Date(Date.UTC(2026, 11, 2, n)),
      })),
    });
    // the worst luck: the newest item is tried first, so the lenders are rejected before the question
    const game = ctx.app.get(GameService) as unknown as { random: () => number };
    const random = game.random;
    game.random = () => 0;
    const agent = await signUp('ender');

    const q = (await ask(agent, 'ending').expect(200)).body;
    game.random = random;
    expect(q.title).toBe('Институт получил большую награду …');
    expect([...q.options].sort()).toEqual(['за открытие', 'за смелость', 'за утечку данных']);
    const result = (await reply(agent, q.id, 'за смелость').expect(200)).body;

    expect(result.correct).toBe(true);
  });

  it('keeps working when answers of the retired mode are still stored', async () => {
    const user = await ctx.prisma.user.findFirstOrThrow({ where: { username: 'owner' } });
    const item = await ctx.prisma.news.findFirstOrThrow();
    await ctx.prisma.answer.create({
      data: { userId: user.id, newsId: item.id, mode: 'source', shownTitle: item.title, options: ['tass'], correctAnswer: 'tass', userAnswer: 'tass', isCorrect: true, answeredAt: new Date() },
    });

    await ask(await signUp('late'), 'source').expect(400);
    const summary = (await request(ctx.http()).get('/api/v1/analytics').expect(200)).body;
    expect(summary.accuracy.map((a: { mode: string }) => a.mode)).not.toContain('source');
  });
});
