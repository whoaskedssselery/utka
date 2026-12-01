import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './app.js';

describe('favorites API', () => {
  let ctx: Awaited<ReturnType<typeof startTestApp>>;
  let ids: string[];

  const signUp = async (username: string) => {
    const agent = request.agent(ctx.http());
    await agent.post('/api/v1/auth/register').send({ username, password: 'long-enough' }).expect(201);
    return agent;
  };

  beforeAll(async () => {
    ctx = await startTestApp();
    const rows = await ctx.prisma.news.createManyAndReturn({
      data: [1, 2, 3].map((n) => ({
        source: 'tass' as const,
        category: 'economy' as const,
        url: `https://example.com/${n}`,
        title: `Новость ${n}`,
        publishedAt: new Date(Date.UTC(2026, 11, 1, n)),
      })),
    });
    ids = rows.map((row) => row.id);
  });
  afterAll(async () => ctx.app.close());

  it('requires a session', async () => {
    await request(ctx.http()).get('/api/v1/favorites').expect(401);
    await request(ctx.http()).put(`/api/v1/favorites/${ids[0]}`).expect(401);
    await request(ctx.http()).delete(`/api/v1/favorites/${ids[0]}`).expect(401);
  });

  it('adds once, lists the latest saved first, pages and removes', async () => {
    const agent = await signUp('first');
    await agent.put(`/api/v1/favorites/${ids[2]}`).expect(204);
    await agent.put(`/api/v1/favorites/${ids[0]}`).expect(204);
    await agent.put(`/api/v1/favorites/${ids[0]}`).expect(204);

    const page = await agent.get('/api/v1/favorites?limit=1').expect(200);
    const next = await agent.get(`/api/v1/favorites?limit=1&cursor=${page.body.nextCursor}`).expect(200);

    expect(page.body.items[0].title).toBe('Новость 1');
    expect(next.body.items[0].title).toBe('Новость 3');
    expect(next.body.nextCursor).toBeNull();
    expect((await agent.get('/api/v1/favorites/ids')).body.ids.sort()).toEqual([ids[0], ids[2]].sort());

    await agent.delete(`/api/v1/favorites/${ids[0]}`).expect(204);
    await agent.delete(`/api/v1/favorites/${ids[0]}`).expect(204);
    expect((await agent.get('/api/v1/favorites')).body.items).toHaveLength(1);
  });

  it('keeps each user to their own list', async () => {
    const other = await signUp('second');

    expect((await other.get('/api/v1/favorites')).body.items).toEqual([]);
  });

  it('answers 404 for news that does not exist', async () => {
    const agent = await signUp('third');

    await agent.put('/api/v1/favorites/00000000-0000-4000-8000-000000000000').expect(404);
  });
});
