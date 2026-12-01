import type { Source } from '@utka/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { IngestService } from '../src/news/ingest.service.js';
import { startTestApp } from './app.js';

const xml = (url: string) => `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>
  <item><title>Новость</title><link>${url}</link><pubDate>Tue, 01 Dec 2026 10:00:00 +0300</pubDate></item>
</channel></rss>`;

describe('IngestService', () => {
  let ctx: Awaited<ReturnType<typeof startTestApp>>;
  const broken = new Set<Source>(['rbc']);
  const fetchFeed = async (source: Source) => {
    if (broken.has(source)) throw new Error('timeout');
    return xml(`https://example.com/${source}`);
  };

  beforeEach(async () => {
    await ctx?.app.close();
    ctx = await startTestApp();
  });
  afterAll(async () => ctx.app.close());

  it('saves the other feeds when one fails', async () => {
    const result = await new IngestService(ctx.prisma, fetchFeed).run();

    expect(result).toEqual({ added: 5, failed: ['rbc'] });
    expect(await ctx.prisma.news.count()).toBe(5);
  });

  it('does not duplicate news already saved', async () => {
    const service = new IngestService(ctx.prisma, fetchFeed);
    await service.run();

    expect((await service.run()).added).toBe(0);
    expect(await ctx.prisma.news.count()).toBe(5);
  });
});
