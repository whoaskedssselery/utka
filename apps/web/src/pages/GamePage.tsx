import { Link } from '@tanstack/react-router';
import { GAME_MODES, MODE_NAMES, type GameMode } from '@utka/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/useAuth';
import { Duck } from '@/features/game/Duck';
import { useStats } from '@/features/game/queries';
import { Round } from '@/features/game/Round';
import { Streak } from '@/features/game/Streak';

function Score() {
  const stats = useStats();
  return stats.data ? <Streak stats={stats.data} /> : null;
}

function Game() {
  const [mode, setMode] = useState<GameMode>('ending');

  return (
    <>
      <div className="relative z-[1] mb-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
        <div role="group" aria-label="Режим игры" className="flex flex-wrap gap-x-7 gap-y-1">
          {GAME_MODES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === mode}
              data-label={MODE_NAMES[value]}
              onClick={() => setMode(value)}
              className="weight-tab on-yellow text-xl md:text-3xl"
            >
              {MODE_NAMES[value]}
            </button>
          ))}
        </div>
        <Score />
      </div>
      {/* a new key drops the previous answer when the mode changes */}
      <Round key={mode} mode={mode} />
    </>
  );
}

export function GamePage() {
  const me = useMe();

  return (
    <div className="game-stage">
      <div className="shell py-6">
        <h1 className="sr-only">Игра</h1>
        {me.data && <Game />}
        {me.data === null && (
          <>
            <div className="relative z-[1] max-w-2xl space-y-8">
              <p className="text-4xl leading-tight font-extrabold tracking-[-0.03em] md:text-6xl">
                Отличите новость от утки
              </p>
              <p className="text-xl">Войдите, чтобы играть: так очки сохранятся и вы попадёте в таблицу лидеров.</p>
              <Button asChild variant="outline" className="answer sm:w-fit sm:min-w-64">
                <Link to="/login">Войти</Link>
              </Button>
            </div>
            <Duck mood="waiting" />
          </>
        )}
        {me.isError && <p role="alert">Сервер не отвечает. Обновите страницу.</p>}
      </div>
    </div>
  );
}
