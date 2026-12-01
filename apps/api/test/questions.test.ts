import { CATEGORIES, SOURCES } from '@utka/shared';
import { describe, expect, it } from 'vitest';
import { changeNumber, makeQuestion } from '../src/game/questions.js';

const news = (over: Partial<Parameters<typeof makeQuestion>[1]> = {}) => ({
  source: 'tass' as const,
  category: 'economy' as const,
  title: 'Выпуск вырос на 15 процентов',
  ...over,
});

/** A predictable stand-in for Math.random. */
const sequence = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length]!;
};

describe('source question', () => {
  it('offers four different sources including the right one', () => {
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const q = makeQuestion('source', news(), () => r)!;

      expect(q.correctAnswer).toBe('tass');
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain('tass');
      expect(q.options.every((o) => (SOURCES as readonly string[]).includes(o))).toBe(true);
      expect(q.title).toBe(news().title);
    }
  });

  it.each([
    ['tass', 'ТАСС: министр прибыл'],
    ['rbc', 'РБК узнал о сделке'],
    ['kommersant', 'Рубль укрепился // Что дальше'],
    ['habr', 'Что читают на Хабре'],
  ] as const)('refuses a %s title that gives itself away', (source, title) => {
    expect(makeQuestion('source', news({ source, title }), () => 0)).toBeNull();
  });
});

describe('category question', () => {
  it('offers four rubrics, never «other»', () => {
    const q = makeQuestion('category', news(), () => 0.5)!;

    expect(q.correctAnswer).toBe('economy');
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain('economy');
    expect(q.options).not.toContain('other');
    expect(q.options.every((o) => (CATEGORIES as readonly string[]).includes(o))).toBe(true);
  });

  it.each([{ source: 'habr' as const }, { source: 'nplus1' as const }, { category: 'other' as const }])(
    'refuses %o',
    (over) => {
      expect(makeQuestion('category', news(over), () => 0)).toBeNull();
    },
  );
});

describe('fake question', () => {
  it('sometimes shows the real title', () => {
    expect(makeQuestion('fake', news(), () => 0.1)).toEqual({
      title: news().title,
      options: ['real', 'fake'],
      correctAnswer: 'real',
    });
  });

  it('sometimes changes the number', () => {
    const q = makeQuestion('fake', news(), sequence(0.9, 0.1, 0.4))!;

    expect(q.correctAnswer).toBe('fake');
    expect(q.title).not.toBe(news().title);
    expect(q.title).toMatch(/^Выпуск вырос на \d+ процентов$/);
  });

  it.each(['politics', 'incidents', 'society', 'world', 'other'] as const)('never touches %s', (category) => {
    expect(makeQuestion('fake', news({ category }), () => 0.9)).toBeNull();
  });

  it('needs a number even for the real variant, or digits would give the answer away', () => {
    expect(makeQuestion('fake', news({ title: 'Рынок вырос' }), () => 0.1)).toBeNull();
  });
});

describe('changeNumber', () => {
  const rolls = [0, 0.2, 0.4, 0.6, 0.8, 0.999];

  it.each(['Продано 1 здание', 'Рост на 2,5% за год', 'Цена 300 рублей', 'Итоги 2026 года'])(
    'always gives a different positive number: %s',
    (title) => {
      for (const r of rolls) {
        const changed = changeNumber(title, () => r)!;
        expect(changed).not.toBe(title);
        expect(changed).not.toMatch(/-\d|(^|\s)0(\s|%|$)/);
      }
    },
  );

  it('keeps the decimal comma', () => {
    expect(changeNumber('Рост на 2,5%', () => 0.5)).toMatch(/^Рост на \d+,\d%$/);
  });

  it('keeps a year looking like a year', () => {
    for (const r of rolls) expect(changeNumber('Итоги 2026 года', () => r)).toMatch(/^Итоги 20\d\d года$/);
  });

  it.each(['Журнал N+1 вышел', 'Вспышка COVID-19', 'Новый GPT5 показали', 'Модель Су-57 в небе'])(
    'leaves numbers inside names alone: %s',
    (title) => {
      expect(changeNumber(title, () => 0)).toBeNull();
    },
  );
});

describe('changeNumber on real headlines', () => {
  const rolls = [0, 0.17, 0.34, 0.5, 0.67, 0.84, 0.999];
  const changed = (title: string) => rolls.map((r) => changeNumber(title, () => r)!);

  it.each(['Скидка 95 процентов', 'Скидка 95% на всё', 'Явка достигла 99,5%'])(
    'keeps a share within a hundred: %s',
    (title) => {
      for (const result of changed(title)) {
        expect(result).not.toBe(title);
        const share = Number(/(\d+(?:,\d+)?)(?:%| процент)/.exec(result)![1]!.replace(',', '.'));
        expect(share).toBeGreaterThan(0);
        expect(share).toBeLessThanOrEqual(100);
      }
    },
  );

  it('keeps a day of the month a real day', () => {
    for (const result of changed('Акции упали впервые с 29 октября')) {
      const day = Number(/с (\d+) октября/.exec(result)![1]);
      expect(day).not.toBe(29);
      expect(day).toBeGreaterThanOrEqual(1);
      expect(day).toBeLessThanOrEqual(28);
    }
  });

  it.each(['Турпоток вырастет до 4,5-5 млн', 'Ждать 10–15 лет', 'Матч закончился 3:2'])(
    'leaves ranges and scores alone: %s',
    (title) => {
      expect(changeNumber(title, () => 0.5)).toBeNull();
    },
  );

  it('still changes a year after a spaced dash', () => {
    expect(changeNumber('Чемпионат по плаванию - 2026', () => 0)).toBe('Чемпионат по плаванию - 2021');
  });
});
