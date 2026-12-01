import type { Stats } from '@utka/shared';
import { DuckMark } from '@/layout/Logo';

/** One duckling per correct answer in a row; the number carries on once the row is full. */
const ROW = 10;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Digits roll to their new value like a mechanical counter. */
function Counter({ value }: { value: number }) {
  const digits = String(value).split('');
  return (
    <span aria-hidden="true" className="flex text-7xl leading-none font-black tabular-nums">
      {digits.map((digit, i) => (
        // keyed from the right, so that a new leading digit does not restart the others
        <span key={digits.length - i} className="h-[1em] overflow-hidden">
          <span className="roll flex flex-col" style={{ transform: `translateY(-${digit}em)` }}>
            {DIGITS.map((n) => (
              <span key={n} className="h-[1em]">
                {n}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

export function Streak({ stats }: { stats: Stats }) {
  const { score, streak, bestStreak } = stats;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <p className="sr-only">{`Серия: ${streak}. Лучшая: ${bestStreak}. Очки: ${score}.`}</p>
      <div className="flex items-end gap-3">
        <Counter value={streak} />
        <span aria-hidden="true" className="pb-1 leading-tight">
          подряд
          <br />
          <span className="text-sm">
            лучшая {bestStreak}, очки {score}
          </span>
        </span>
      </div>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: ROW }, (_, i) => {
          const on = i < streak;
          return (
            <span key={i} data-duckling={on ? 'lit' : 'empty'} className="duckling">
              <DuckMark className="w-6 sm:w-8" />
            </span>
          );
        })}
      </div>
    </div>
  );
}
