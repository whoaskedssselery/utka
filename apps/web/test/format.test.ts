import { describe, expect, it } from 'vitest';
import { formatWhen } from '@/lib/format';

const now = new Date('2026-12-01T12:00:00Z');

describe('formatWhen', () => {
  it.each([
    ['2026-12-01T11:59:40Z', 'только что'],
    ['2026-12-01T11:48:00Z', '12 мин назад'],
    ['2026-12-01T09:00:00Z', '3 ч назад'],
    // a feed clock running ahead must not produce a negative age
    ['2026-12-01T12:05:00Z', 'только что'],
  ])('%s → %s', (at, expected) => {
    expect(formatWhen(at, now)).toBe(expected);
  });

  it('shows the date after a day', () => {
    expect(formatWhen('2026-11-28T09:00:00Z', now)).toMatch(/28 нояб/);
  });
});
