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

export const GAME_MODES = ['ending', 'category', 'fake'] as const;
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
  /** words looked for in the title */
  q: z.string().trim().max(100).optional(),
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

export const MODE_NAMES: Record<GameMode, string> = {
  ending: 'Закончи заголовок',
  category: 'Угадай рубрику',
  fake: 'Правда или фейк',
};

export const questionRequestSchema = z.object({ mode: z.enum(GAME_MODES) });

export const questionSchema = z.object({
  id: z.uuid(),
  mode: z.enum(GAME_MODES),
  title: z.string(),
  /** endings of a headline, category codes, or 'real' and 'fake' */
  options: z.array(z.string()),
});
export type Question = z.infer<typeof questionSchema>;

export const answerRequestSchema = z.object({ answer: z.string().min(1).max(300) });

export const statsSchema = z.object({
  score: z.number().int(),
  answered: z.number().int(),
  streak: z.number().int(),
  bestStreak: z.number().int(),
});
export type Stats = z.infer<typeof statsSchema>;

export const answerResultSchema = z.object({
  correct: z.boolean(),
  correctAnswer: z.string(),
  news: newsItemSchema,
  stats: statsSchema,
});
export type AnswerResult = z.infer<typeof answerResultSchema>;

export const leaderboardQuerySchema = z.object({
  mode: z.enum(GAME_MODES).optional(),
  limit: z.coerce.number().int().min(1).max(PAGE_LIMIT.max).default(PAGE_LIMIT.default),
});
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;

export const leaderboardSchema = z.object({
  items: z.array(z.object({ username: z.string(), score: z.number().int(), answered: z.number().int() })),
});
export type Leaderboard = z.infer<typeof leaderboardSchema>;

const count = z.number().int();

/** Totals only: nothing here points at a particular person. */
export const analyticsSchema = z.object({
  totals: z.object({ news: count, users: count, favorites: count, reads: count, answers: count }),
  bySource: z.array(z.object({ source: z.enum(SOURCES), news: count, reads: count })),
  byCategory: z.array(z.object({ category: z.enum(CATEGORIES), news: count, reads: count })),
  topRead: z.array(z.object({ news: newsItemSchema, reads: count })),
  accuracy: z.array(z.object({ mode: z.enum(GAME_MODES), answered: count, correct: count })),
});
export type Analytics = z.infer<typeof analyticsSchema>;
