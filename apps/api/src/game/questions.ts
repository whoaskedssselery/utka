import { CATEGORIES, SOURCES, type Category, type GameMode, type Source } from '@utka/shared';

export type Random = () => number;
export const RANDOM = Symbol('RANDOM');

export interface Material {
  source: Source;
  category: Category;
  title: string;
}

export interface NewQuestion {
  title: string;
  options: string[];
  correctAnswer: string;
}

const OPTIONS = 4;
/** Words in a title that name the publisher. */
const SELF_MENTION: Record<Source, RegExp> = {
  lenta: /лент[аыеу]\.?ру|lenta/i,
  rbc: /РБК|RBC/i,
  tass: /ТАСС/i,
  // «//» is how Kommersant joins a headline and its subtitle
  kommersant: /коммерсант|\/\//i,
  habr: /хабр|habr/i,
  nplus1: /N\s?\+\s?1/i,
};
const RUBRIC_SOURCES: readonly Source[] = ['lenta', 'rbc', 'tass', 'kommersant'];
/** An allowlist: a made-up headline must not touch politics, incidents or people's fates. */
const FAKE_CATEGORIES: readonly Category[] = ['economy', 'sport', 'science', 'tech', 'culture'];
/**
 * A number standing on its own: not a part of a name (COVID-19, N+1), a range (10–15) or a score (3:2),
 * because changing one side of those gives nonsense.
 */
const NUMBER = /(?<![\p{L}\d+\-–—.,:])\d+(,\d+)?(?![\p{L}\d]|[+\-–—:.,][\p{L}\d])/gu;
const SHARE_AFTER = /^\s*(%|процент)/;
const MONTH_AFTER = /^\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)/;

const pick = <T>(items: readonly T[], random: Random): T => items[Math.floor(random() * items.length)]!;

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

function choices<T extends string>(correct: T, all: readonly T[], random: Random): T[] {
  const wrong = shuffle(all.filter((option) => option !== correct), random).slice(0, OPTIONS - 1);
  return shuffle([correct, ...wrong], random);
}

/** Replaces one number with a different, similar looking one; null when there is none to replace. */
export function changeNumber(title: string, random: Random): string | null {
  const matches = [...title.matchAll(NUMBER)];
  if (!matches.length) return null;

  const match = pick(matches, random);
  const text = match[0];
  const decimals = text.split(',')[1]?.length ?? 0;
  const value = Number(text.replace(',', '.'));
  const isYear = !decimals && value >= 1900 && value <= 2099;

  const after = title.slice(match.index + text.length);
  const limit = MONTH_AFTER.test(after) ? 28 : SHARE_AFTER.test(after) && value <= 100 ? 100 : Infinity;
  const similar = [value * 2, value * 3, value + 3, value + 7, value > 3 ? value / 2 : value + 5];
  // near a limit there may be nothing bigger left, so smaller values join the choice
  const fitting = [...similar, value - 3, value - 7, value / 3].filter(
    (v) => v >= 1 && v <= limit && v.toFixed(decimals) !== value.toFixed(decimals),
  );

  const replacement = isYear
    ? value + pick([-5, -3, -2, -1, 1, 2], random)
    : pick(limit === Infinity ? similar : fitting, random);
  const formatted = replacement.toFixed(decimals).replace('.', ',');

  return title.slice(0, match.index) + formatted + title.slice(match.index + text.length);
}

/** Builds a question from a news item, or null when the item does not suit the mode. */
export function makeQuestion(mode: GameMode, news: Material, random: Random): NewQuestion | null {
  const { source, category, title } = news;

  if (mode === 'source') {
    if (SELF_MENTION[source].test(title)) return null;
    return { title, options: choices(source, SOURCES, random), correctAnswer: source };
  }

  if (mode === 'category') {
    if (category === 'other' || !RUBRIC_SOURCES.includes(source)) return null;
    const rubrics = CATEGORIES.filter((c) => c !== 'other');
    return { title, options: choices(category, rubrics, random), correctAnswer: category };
  }

  // both variants need a number, otherwise digits would give the answer away
  if (!FAKE_CATEGORIES.includes(category) || !title.match(NUMBER)) return null;
  const real = random() < 0.5;
  const shown = real ? title : changeNumber(title, random)!;
  return { title: shown, options: ['real', 'fake'], correctAnswer: real ? 'real' : 'fake' };
}
