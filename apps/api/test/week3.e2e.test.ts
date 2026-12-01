import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { IngestService } from '../src/news/ingest.service.js';
import { startTestApp } from './app.js';

describe('reading log, search, analytics and caching', () => {
  let ctx: Awaited<ReturnType<typeof startTestApp>>;
  let ids: string[];
  const get = (path: string) => request(ctx.http()).get(`/api/v1${path}`);

  beforeAll(async () => {
    ctx = await startTestApp({ CACHE_SECONDS: 60 });
    const titles = ['Рубль укрепился', 'Новый телескоп', 'Скидка 100% на всё', 'Рублёвые вклады'];
    const rows = await ctx.prisma.news.createManyAndReturn({
      data: titles.map((title, i) => ({
        source: i === 1 ? ('nplus1' as const) : ('tass' as const),
        category: i === 1 ? ('science' as const) : ('economy' as const),
        url: `https://example.com/${i}`,
        title,
        publishedAt: new Date(Date.UTC(2026, 11, 1, i)),
      })),
    });
    ids = rows.map((r) => r.id);
  });
  afterAll(async () => ctx.app.close());

  it('records who read what, guests included', async () => {
    await request(ctx.http()).post(`/api/v1/news/${ids[0]}/read`).expect(204);
    const agent = request.agent(ctx.http());
    await agent.post('/api/v1/auth/register').send({ username: 'reader', password: 'long-enough' });
    await agent.post(`/api/v1/news/${ids[0]}/read`).expect(204);
    await agent.post(`/api/v1/news/${ids[1]}/read`).expect(204);

    const rows = await ctx.prisma.read.findMany();
    expect(rows).toHaveLength(3);
    expect(rows.filter((r) => r.userId === null)).toHaveLength(1);
    await request(ctx.http()).post('/api/v1/news/00000000-0000-4000-8000-000000000000/read').expect(404);
  });

  it('finds news by a part of the title, ignoring case', async () => {
    const res = await get(`/news?q=${encodeURIComponent('рубл')}`).expect(200);

    expect(res.body.items.map((n: { title: string }) => n.title).sort()).toEqual(['Рубль укрепился', 'Рублёвые вклады']);
  });

  it.each(['%', '_', "'; DROP TABLE news; --"])('treats «%s» as plain text', async (q) => {
    const res = await get(`/news?q=${encodeURIComponent(q)}`).expect(200);

    expect(res.body.items.every((n: { title: string }) => n.title.includes(q))).toBe(true);
    expect(await ctx.prisma.news.count()).toBe(4);
  });

  it('summarises reading and playing without naming anyone', async () => {
    const res = await get('/analytics').expect(200);

    expect(res.body.totals).toEqual({ news: 4, users: 1, favorites: 0, reads: 3, answers: 0 });
    expect(res.body.bySource).toContainEqual({ source: 'tass', news: 3, reads: 2 });
    expect(res.body.byCategory).toContainEqual({ category: 'science', news: 1, reads: 1 });
    expect(res.body.topRead[0]).toMatchObject({ reads: 2, news: { title: 'Рубль укрепился' } });
    expect(res.body.accuracy).toEqual([]);
    expect(JSON.stringify(res.body)).not.toContain('reader');
  });

  it('serves a repeated list from the cache until new news arrive', async () => {
    const first = (await get('/news')).body.items.length;
    await ctx.prisma.news.create({
      data: { source: 'tass', category: 'other', url: 'https://example.com/late', title: 'Поздняя', publishedAt: new Date() },
    });
    expect((await get('/news')).body.items).toHaveLength(first);

    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title><item><title>Из сбора</title>
      <link>https://example.com/fresh</link><pubDate>Tue, 01 Dec 2026 10:00:00 +0300</pubDate></item></channel></rss>`;
    const ingest = ctx.app.get(IngestService);
    Reflect.set(ingest, 'fetchFeed', async () => xml);
    await ingest.run();

    expect((await get('/news')).body.items.length).toBeGreaterThan(first);
  });
});
