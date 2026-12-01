import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Streak } from '@/features/game/Streak';
import { MacScrollbar, thumbGeometry } from '@/layout/MacScrollbar';
import './utils';

const lit = (container: HTMLElement) => container.querySelectorAll('[data-duckling="lit"]').length;

describe('streak', () => {
  it('lights one duckling for every correct answer in a row', () => {
    const { container } = render(<Streak stats={{ score: 7, answered: 9, streak: 3, bestStreak: 5 }} />);

    expect(lit(container)).toBe(3);
    expect(container.querySelectorAll('[data-duckling]').length).toBe(10);
    expect(screen.getByText('Серия: 3. Лучшая: 5. Очки: 7.')).toBeTruthy();
  });

  it('keeps counting after the row of ducklings is full', () => {
    const { container } = render(<Streak stats={{ score: 14, answered: 14, streak: 14, bestStreak: 14 }} />);

    expect(lit(container)).toBe(10);
    expect(screen.getByText(/Серия: 14\./)).toBeTruthy();
  });
});

describe('scrollbar', () => {
  it('sizes and places the thumb in proportion to the page', () => {
    expect(thumbGeometry({ page: 2000, view: 500, scrolled: 0, track: 400 })).toEqual({ height: 100, top: 0 });
    expect(thumbGeometry({ page: 2000, view: 500, scrolled: 1500, track: 400 })).toEqual({ height: 100, top: 300 });
  });

  it('keeps the thumb big enough to grab on a very long page', () => {
    expect(thumbGeometry({ page: 100_000, view: 500, scrolled: 0, track: 400 })!.height).toBe(36);
  });

  it('has no thumb when there is nothing to scroll', () => {
    expect(thumbGeometry({ page: 500, view: 500, scrolled: 0, track: 400 })).toBeNull();
  });

  it('stays out of the way without a mouse', () => {
    const { container } = render(<MacScrollbar />);

    expect(container.firstChild).toBeNull();
  });
});
