import { describe, expect, it } from 'vitest';
import { parseFeed } from '../src/news/parse-feed.js';

const feed = (items: string) =>
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>t</title>${items}</channel></rss>`;

const item = (extra = '', link = 'https://example.com/a') => `<item>
  <title>Заголовок &amp; ещё</title>
  <link>${link}</link>
  <pubDate>Tue, 01 Dec 2026 13:46:07 +0300</pubDate>
  ${extra}
</item>`;

describe('parseFeed', () => {
  it('turns an item into a news record', async () => {
    const xml = feed(
      item(`<description><![CDATA[<p>Первый&nbsp;абзац.</p>  <b>Второй</b>]]></description>
        <category>Экономика</category>
        <enclosure url="https://example.com/a.jpg" type="image/jpeg" length="1"/>`),
    );

    const [news] = await parseFeed(xml, 'lenta');

    expect(news).toEqual({
      source: 'lenta',
      url: 'https://example.com/a',
      title: 'Заголовок & ещё',
      summary: 'Первый абзац. Второй',
      category: 'economy',
      sourceCategory: 'Экономика',
      imageUrl: 'https://example.com/a.jpg',
      publishedAt: new Date('2026-12-01T10:46:07.000Z'),
    });
  });

  it('keeps summary, category and image empty when the feed has none', async () => {
    const [news] = await parseFeed(feed(item('<description><![CDATA[]]></description>')), 'lenta');

    expect(news).toMatchObject({ summary: null, imageUrl: null, sourceCategory: null, category: 'other' });
  });

  it.each([
    ['habr', 'tech'],
    ['nplus1', 'science'],
  ] as const)('gives every %s item the category %s', async (source, category) => {
    const [news] = await parseFeed(feed(item('<category>linux</category>')), source);

    expect(news?.category).toBe(category);
  });

  it.each([
    ['rbc', 'Политика', 'politics'],
    ['tass', 'Происшествия', 'incidents'],
    ['tass', 'Экономика и бизнес', 'economy'],
    ['kommersant', 'Мир', 'world'],
    ['kommersant', 'Новости', 'other'],
    ['lenta', 'Наука и техника', 'science'],
    ['lenta', 'Невиданная рубрика', 'other'],
  ] as const)('maps %s category «%s» to %s', async (source, raw, category) => {
    const [news] = await parseFeed(feed(item(`<category>${raw}</category>`)), source);

    expect(news?.category).toBe(category);
  });

  it('skips items without a usable link, title or date', async () => {
    const xml = feed(
      item('', 'javascript:alert(1)') +
        '<item><link>https://example.com/b</link><pubDate>Tue, 01 Dec 2026 13:46:07 +0300</pubDate></item>' +
        '<item><title>x</title><link>https://example.com/c</link><pubDate>вчера</pubDate></item>',
    );

    expect(await parseFeed(xml, 'tass')).toEqual([]);
  });

  it('drops non-http images and shortens long summaries', async () => {
    const xml = feed(
      item(`<description>${'слово '.repeat(200)}</description>
        <enclosure url="data:image/png;base64,AAAA" type="image/png" length="1"/>`),
    );

    const [news] = await parseFeed(xml, 'tass');

    expect(news?.imageUrl).toBeNull();
    expect(news!.summary!.length).toBeLessThanOrEqual(500);
    expect(news!.summary!.endsWith('…')).toBe(true);
  });

  it('does not take a video enclosure for a picture', async () => {
    const xml = feed(
      item(`<enclosure url="https://example.com/v.mp4" type="video/mp4" length="1"/>`),
    );

    expect((await parseFeed(xml, 'rbc'))[0]?.imageUrl).toBeNull();
  });

  it('takes the picture when it follows a video', async () => {
    const xml = feed(
      item(`<enclosure url="https://example.com/v.mp4" type="video/mp4" length="1"/>
        <enclosure url="https://example.com/p.jpg" type="image/jpeg" length="1"/>`),
    );

    expect((await parseFeed(xml, 'rbc'))[0]?.imageUrl).toBe('https://example.com/p.jpg');
  });

  it('rejects a document that is not a feed', async () => {
    await expect(parseFeed('<html>blocked</html>', 'rbc')).rejects.toThrow();
  });
});
