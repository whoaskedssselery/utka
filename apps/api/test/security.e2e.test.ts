import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseFeed } from '../src/news/parse-feed.js';
import { startTestApp } from './app.js';

const INJECTIONS = ["' OR '1'='1", "'; DROP TABLE users; --", '1 UNION SELECT password_hash FROM users'];

describe('security', () => {
  let ctx: Awaited<ReturnType<typeof startTestApp>>;
  const get = (path: string) => request(ctx.http()).get(`/api/v1${path}`);

  beforeAll(async () => {
    ctx = await startTestApp();
    await ctx.prisma.user.create({ data: { username: 'victim', passwordHash: 'hash' } });
  });
  afterAll(async () => ctx.app.close());

  const intact = async () => expect(await ctx.prisma.user.count()).toBeGreaterThan(0);

  it.each(INJECTIONS)('SQL injection «%s» changes nothing', async (payload) => {
    const p = encodeURIComponent(payload);
    for (const path of [`/news?source=${p}`, `/news?category=${p}`, `/news?cursor=${p}`, `/news?limit=${p}`, `/news/${p}`]) {
      expect((await get(path)).status).toBe(400);
    }
    expect((await get(`/game/leaderboard?mode=${p}`)).status).toBe(400);
    expect((await get(`/news?q=${p}`)).body.items).toEqual([]);

    const login = await request(ctx.http()).post('/api/v1/auth/login').send({ username: payload, password: payload });
    expect(login.status).toBe(400);
    const asPassword = await request(ctx.http()).post('/api/v1/auth/login').send({ username: 'victim', password: payload });
    expect([400, 401]).toContain(asPassword.status);
    await intact();
  });

  it('refuses a token signed with another key and an unsigned one', async () => {
    const victim = await ctx.prisma.user.findFirstOrThrow();
    const forged = new JwtService({ secret: 'another-secret-another-secret-0000' }).sign({ sub: victim.id });
    const unsigned = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: victim.id })).toString('base64url')}.`;

    for (const token of [forged, unsigned]) {
      expect((await get('/auth/me').set('cookie', `session=${token}`)).status).toBe(401);
    }
  });

  it('keeps markup from a feed out of the stored text', async () => {
    const [item] = await parseFeed(
      `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title><item>
        <title><![CDATA[<img src=x onerror=alert(1)>Заголовок]]></title>
        <description><![CDATA[<script>alert(1)</script>Текст]]></description>
        <link>https://example.com/x</link><pubDate>Tue, 01 Dec 2026 10:00:00 +0300</pubDate>
      </item></channel></rss>`,
      'tass',
    );

    expect(item!.title).toBe('Заголовок');
    expect(item!.summary).not.toContain('<');
  });

  it('does not reveal internals in errors', async () => {
    const res = await get('/news?cursor=%00');

    expect(JSON.stringify(res.body)).not.toMatch(/prisma|stack|select|node_modules/i);
  });

  it('allows no other site to read the answers', async () => {
    const res = await get('/news').set('origin', 'https://evil.example');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not follow an XML entity pointing at a local file', async () => {
    const xml = `<?xml version="1.0"?><!DOCTYPE r [<!ENTITY x SYSTEM "file:///etc/passwd">]>
      <rss version="2.0"><channel><title>t</title><item><title>&x;</title><link>https://example.com/y</link>
      <pubDate>Tue, 01 Dec 2026 10:00:00 +0300</pubDate></item></channel></rss>`;

    const result = await parseFeed(xml, 'tass').then((items) => JSON.stringify(items), () => 'rejected');

    expect(result).not.toContain('root:');
  });
});
