import type { Category, Source } from '@utka/shared';

/** Sources whose feeds have no real rubrics. */
const FIXED: Partial<Record<Source, Category>> = { habr: 'tech', nplus1: 'science' };

/** Rubric names as the feeds spell them, lower-cased. */
const BY_NAME: Record<string, Category> = {
  политика: 'politics',
  власть: 'politics',
  россия: 'society',
  общество: 'society',
  москва: 'society',
  'московская область': 'society',
  жизнь: 'society',
  'среда обитания': 'society',
  'бывший ссср': 'world',
  мир: 'world',
  'в мире': 'world',
  экономика: 'economy',
  'экономика и бизнес': 'economy',
  экономики: 'economy',
  инвестиции: 'economy',
  финансы: 'economy',
  бизнес: 'economy',
  индустрии: 'economy',
  потребление: 'economy',
  недвижимость: 'economy',
  происшествия: 'incidents',
  'силовые структуры': 'incidents',
  спорт: 'sport',
  хоккей: 'sport',
  футбол: 'sport',
  наука: 'science',
  'наука и техника': 'science',
  'интернет и сми': 'tech',
  'медиа и телеком': 'tech',
  культура: 'culture',
};

export function toCategory(source: Source, rubric: string | null): Category {
  return FIXED[source] ?? BY_NAME[rubric?.toLowerCase() ?? ''] ?? 'other';
}
