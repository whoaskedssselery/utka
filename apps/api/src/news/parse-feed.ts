import type { Category, Source } from '@utka/shared';
import Parser from 'rss-parser';
import { toCategory } from './categories.js';

export interface ParsedNews {
  source: Source;
  url: string;
  title: string;
  summary: string | null;
  category: Category;
  sourceCategory: string | null;
  imageUrl: string | null;
  publishedAt: Date;
}

const SUMMARY_LIMIT = 500;
const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  laquo: '«',
  raquo: '»',
  mdash: '—',
  ndash: '–',
  hellip: '…',
};

// rss-parser keeps only the first enclosure by default, and it may be a video
const parser = new Parser<object, { enclosures?: Enclosure[] }>({
  customFields: { item: [['enclosure', 'enclosures', { keepArray: true }]] },
});

interface Enclosure {
  $?: { url?: string; type?: string };
}

function pictureOf(enclosures: Enclosure[] = []): string | null {
  const picture = enclosures.find((e) => e.$?.type?.startsWith('image/') ?? true);
  return webUrl(picture?.$?.url);
}

/** Strips markup: the app shows plain text only. */
function toText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? match;
      const point = code[1]?.toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function shorten(text: string): string {
  if (text.length <= SUMMARY_LIMIT) return text;
  const cut = text.slice(0, SUMMARY_LIMIT - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : cut.length)}…`;
}

function webUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/** A category is a string, or an object with the text under `_` when it carries attributes. */
function rubricOf(categories: unknown): string | null {
  const first: unknown = Array.isArray(categories) ? categories[0] : undefined;
  const text = typeof first === 'string' ? first : (first as { _?: unknown } | undefined)?._;
  return typeof text === 'string' && text.trim() ? text.trim() : null;
}

export async function parseFeed(xml: string, source: Source): Promise<ParsedNews[]> {
  const feed = await parser.parseString(xml);

  return feed.items.flatMap((item): ParsedNews[] => {
    const url = webUrl(item.link);
    const title = toText(item.title ?? '');
    const publishedAt = new Date(item.pubDate ?? '');
    if (!url || !title || Number.isNaN(publishedAt.getTime())) return [];

    const sourceCategory = rubricOf(item.categories);
    const summary = toText(item.content ?? '');

    return [
      {
        source,
        url,
        title,
        summary: summary ? shorten(summary) : null,
        category: toCategory(source, sourceCategory),
        sourceCategory,
        imageUrl: pictureOf(item.enclosures),
        publishedAt,
      },
    ];
  });
}
