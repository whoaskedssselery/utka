import type { Source } from '@utka/shared';

export const FEED_URLS: Record<Source, string> = {
  lenta: 'https://lenta.ru/rss',
  rbc: 'https://rssexport.rbc.ru/rbcnews/news/30/full.rss',
  tass: 'https://tass.ru/rss/v2.xml',
  kommersant: 'https://www.kommersant.ru/rss/news.xml',
  habr: 'https://habr.com/ru/rss/articles/?fl=ru',
  nplus1: 'https://nplus1.ru/rss',
};

export type FetchFeed = (source: Source) => Promise<string>;
export const FETCH_FEED = Symbol('FETCH_FEED');

const MAX_BYTES = 5 * 1024 * 1024;

export const fetchFeed: FetchFeed = async (source) => {
  const res = await fetch(FEED_URLS[source], {
    headers: { 'user-agent': 'utka-rss/1.0' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

  // read in chunks so an endless response cannot exhaust the memory
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) throw new Error('feed is too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
};
