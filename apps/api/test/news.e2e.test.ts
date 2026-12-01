import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './app.js';

describe('news API', () => {
  let ctx: Awaited<ReturnType<typeof startTestApp>>;

  beforeAll(async () => {
    ctx = await startTestApp();
    await ctx.prisma.news.createMany({
      data: [1, 2, 3, 4, 5].map((n) => ({
        source: n % 2 ? ('tass' as const) : ('habr' as const),
        category: n % 2 ? ('economy' as const) : ('tech' as const),
        url: `https://example.com/${n}`,
        title: `Новость ${n}`,
        // 3 and 4 share a timestamp: paging must still return both exactly once
        publishedAt: new Date(Date.UTC(2026, 11, 1, n === 4 ? 3 : n)),
      })),
    });
  });
  afterAll(async () => ctx.app.close());

  const list = (query = '') => request(ctx.http()).get(`/api/v1/news${query}`);

  it('returns the newest news first', async () => {
    const res = await list();

    expect(res.status).toBe(200);
    expect(res.body.items[0].title).toBe('Новость 5');
    expect(res.body.items).toHaveLength(5);
    expect(res.body.nextCursor).toBeNull();
    expect(Object.keys(res.body.items[0]).sort()).toEqual(
      ['category', 'id', 'imageUrl', 'publishedAt', 'source', 'summary', 'title', 'url'],
    );
  });

  it('pages through everything without gaps or repeats', async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const res: request.Response = await list(`?limit=2${cursor ? `&cursor=${cursor}` : ''}`);
      seen.push(...res.body.items.map((item: { title: string }) => item.title));
      cursor = res.body.nextCursor;
    } while (cursor);

    expect(seen.sort()).toEqual([1, 2, 3, 4, 5].map((n) => `Новость ${n}`));
  });

  it('filters by source and category', async () => {
    expect((await list('?source=habr')).body.items).toHaveLength(2);
    expect((await list('?category=economy')).body.items).toHaveLength(3);
    expect((await list('?source=habr&category=economy')).body.items).toHaveLength(0);
  });

  it.each(['?limit=0', '?limit=51', '?source=bbc', '?cursor=garbage', "?source=tass'--"])(
    'rejects %s with 400',
    async (query) => {
      const res = await list(query);

      expect(res.status).toBe(400);
      expect(res.headers['content-type']).toContain('application/problem+json');
    },
  );

  it('returns one item by id, 404 for a missing one, 400 for a malformed id', async () => {
    const [first] = (await list('?limit=1')).body.items;

    expect((await list(`/${first.id}`)).body.title).toBe('Новость 5');
    expect((await list('/00000000-0000-4000-8000-000000000000')).status).toBe(404);
    expect((await list('/1')).status).toBe(400);
  });

  it('documents the query parameters', async () => {
    const res = await request(ctx.http()).get('/api/docs-json');
    const names = res.body.paths['/api/v1/news'].get.parameters.map((p: { name: string }) => p.name);

    expect(names.sort()).toEqual(['category', 'cursor', 'limit', 'q', 'source']);
  });
});
