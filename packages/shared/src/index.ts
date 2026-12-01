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
