import { CATEGORIES, type Category, type GameMode, type Source } from '@utka/shared';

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
const ENDINGS = 3;
const LONGEST_ENDING = 6;
/** A headline is cut before one of these, so that every offered ending continues it grammatically. */
const PREPOSITIONS = new Set(
  'в во на за из о об с со по для от к ко у до после при под над без перед из-за из-под'.split(' '),
);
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

/** Words of the headline itself, without the subtitle Kommersant joins to it. */
const wordsOf = (title: string) =>
  title.split(' // ')[0]!.replace(/\.+$/, '').trim().split(/\s+/);

const count = (text: string, mark: string) => text.split(mark).length - 1;

/** A piece may not start a new sentence or leave a quote or a bracket half open. */
const isClean = (piece: string) =>
  !/[.!?:;]( |$)| [—–-] /.test(piece) &&
  count(piece, '«') === count(piece, '»') &&
  count(piece, '(') === count(piece, ')') &&
  count(piece, '"') % 2 === 0;

/** The ending that starts at the last use of the preposition, or null when it cannot stand alone. */
function endingFrom(words: string[], preposition: string): string | null {
  const start = words.lastIndexOf(preposition);
  const length = words.length - start;
  if (start < 1 || length < 2 || length > LONGEST_ENDING) return null;
  const ending = words.slice(start).join(' ');
  return isClean(ending) ? ending : null;
}

function endingQuestion(news: Material, random: Random, others: readonly Material[]): NewQuestion | null {
  const words = wordsOf(news.title);
  const start = words.findLastIndex((word) => PREPOSITIONS.has(word));
  // at least three words must remain, or there is nothing to go by
  if (start < 3) return null;

  const preposition = words[start]!;
  const correct = endingFrom(words, preposition);
  const head = words.slice(0, start).join(' ');
  if (!correct || count(head, '«') !== count(head, '»') || count(head, '"') % 2) return null;

  const wrong = new Set<string>();
  for (const other of others) {
    if (!FAKE_CATEGORIES.includes(other.category)) continue;
    const ending = endingFrom(wordsOf(other.title), preposition);
    if (ending && ending.toLowerCase() !== correct.toLowerCase()) wrong.add(ending);
  }
  if (wrong.size < ENDINGS - 1) return null;

  const options = shuffle([correct, ...shuffle([...wrong], random).slice(0, ENDINGS - 1)], random);
  return { title: `${head} …`, options, correctAnswer: correct };
}

/**
 * Builds a question from a news item, or null when the item does not suit the mode.
 * `others` supplies wrong endings.
 */
export function makeQuestion(
  mode: GameMode,
  news: Material,
  random: Random,
  others: readonly Material[] = [],
): NewQuestion | null {
  const { source, category, title } = news;

  if (mode === 'ending') {
    // made-up combinations obey the same limits as fakes
    return FAKE_CATEGORIES.includes(category) ? endingQuestion(news, random, others) : null;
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
