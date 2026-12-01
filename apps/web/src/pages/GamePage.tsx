import { Link } from '@tanstack/react-router';
import { GAME_MODES, MODE_NAMES, type GameMode } from '@utka/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/useAuth';
import { useStats } from '@/features/game/queries';
import { Round } from '@/features/game/Round';

function Score() {
  const stats = useStats();
  if (!stats.data) return null;
  const { score, streak, bestStreak } = stats.data;
  return (
    <p className="text-muted-foreground tabular-nums">
      Очки: <strong className="text-foreground">{score}</strong> · Серия:{' '}
      <strong className="text-foreground">{streak}</strong> · Лучшая: {bestStreak}
    </p>
  );
}

function Game() {
  const [mode, setMode] = useState<GameMode>('source');

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div role="group" aria-label="Режим игры" className="flex flex-wrap gap-2">
          {GAME_MODES.map((value) => (
            <Button
              key={value}
              variant={value === mode ? 'default' : 'outline'}
              size="lg"
              aria-pressed={value === mode}
              onClick={() => setMode(value)}
            >
              {MODE_NAMES[value]}
            </Button>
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
    <div className="space-y-4">
      <h1 className="font-heading text-3xl font-bold">Игра</h1>
      {me.data && <Game />}
      {me.data === null && (
        <div className="space-y-4">
          <p>Войдите, чтобы играть: так очки сохранятся и вы попадёте в таблицу лидеров.</p>
          <Button asChild size="lg">
            <Link to="/login">Войти</Link>
          </Button>
        </div>
      )}
      {me.isError && <p role="alert">Сервер не отвечает. Обновите страницу.</p>}
    </div>
  );
}
