import { z } from 'zod';

export const SOURCES = ['lenta', 'rbc', 'tass', 'kommersant', 'habr', 'nplus1'] as const;
export type Source = (typeof SOURCES)[number];

export const CATEGORIES = [
  'politics',
  'society',
  'economy',
  'world',
  'incidents',
  'sport',
  'science',
  'tech',
  'culture',
  'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const GAME_MODES = ['source', 'category', 'fake'] as const;
export type GameMode = (typeof GAME_MODES)[number];

export const healthSchema = z.object({
  status: z.enum(['ok', 'error']),
  database: z.enum(['up', 'down']),
});
export type Health = z.infer<typeof healthSchema>;

export const PAGE_LIMIT = { default: 20, max: 50 } as const;

export const pageQuerySchema = z.object({
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(PAGE_LIMIT.max).default(PAGE_LIMIT.default),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export const newsQuerySchema = pageQuerySchema.extend({
  source: z.enum(SOURCES).optional(),
  category: z.enum(CATEGORIES).optional(),
});
export type NewsQuery = z.infer<typeof newsQuerySchema>;

export const newsItemSchema = z.object({
  id: z.uuid(),
  source: z.enum(SOURCES),
  url: z.url(),
  title: z.string(),
  summary: z.string().nullable(),
  category: z.enum(CATEGORIES),
  imageUrl: z.url().nullable(),
  publishedAt: z.iso.datetime(),
});
export type NewsItem = z.infer<typeof newsItemSchema>;

export const newsPageSchema = z.object({
  items: z.array(newsItemSchema),
  nextCursor: z.string().nullable(),
});
export type NewsPage = z.infer<typeof newsPageSchema>;

export const SOURCE_NAMES: Record<Source, string> = {
  lenta: 'Lenta.ru',
  rbc: 'РБК',
  tass: 'ТАСС',
  kommersant: 'Коммерсантъ',
  habr: 'Хабр',
  nplus1: 'N+1',
};

export const CATEGORY_NAMES: Record<Category, string> = {
  politics: 'Политика',
  society: 'Общество',
  economy: 'Экономика',
  world: 'Мир',
  incidents: 'Происшествия',
  sport: 'Спорт',
  science: 'Наука',
  tech: 'Технологии',
  culture: 'Культура',
  other: 'Разное',
};

/** bcrypt ignores everything after 72 bytes, so longer passwords are refused. */
export const credentialsSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-zа-яё0-9_]{3,24}$/, 'От 3 до 24 символов: буквы, цифры, подчёркивание'),
  password: z
    .string()
    .min(8, 'Не короче 8 символов')
    .refine((value) => new TextEncoder().encode(value).length <= 72, 'Слишком длинный пароль'),
});
export type Credentials = z.infer<typeof credentialsSchema>;

export const userSchema = z.object({ id: z.uuid(), username: z.string() });
export type User = z.infer<typeof userSchema>;

export const favoriteIdsSchema = z.object({ ids: z.array(z.uuid()) });
export type FavoriteIds = z.infer<typeof favoriteIdsSchema>;
