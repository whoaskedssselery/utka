import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table';
import { GAME_MODES, MODE_NAMES, type GameMode, type Leaderboard } from '@utka/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLeaderboard } from '@/features/game/queries';

type Player = Leaderboard['items'][number];

const features = tableFeatures({});
const column = createColumnHelper<typeof features, Player>();
const columns = column.columns([
  column.display({ id: 'place', header: 'Место', cell: ({ row }) => row.index + 1 }),
  column.accessor('username', { header: 'Игрок' }),
  column.accessor('score', { header: 'Очки' }),
  column.accessor((p) => `${Math.round((p.score / p.answered) * 100)}%`, { id: 'accuracy', header: 'Точность' }),
]);
const NOBODY: Player[] = [];

function Players({ players }: { players: Player[] }) {
  const table = useTable({ features, columns, data: players });

  return (
    <Table className="text-base tabular-nums">
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => (
              <TableHead key={header.id}>
                <table.FlexRender header={header} />
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getAllCells().map((cell) => (
              <TableCell key={cell.id}>
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function LeaderboardPage() {
  const [mode, setMode] = useState<GameMode | undefined>();
  const query = useLeaderboard(mode);
  const players = query.data?.items ?? NOBODY;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4">
        <h1 className="font-heading text-3xl font-bold">Лидеры</h1>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mode">Режим</Label>
          <NativeSelect id="mode" value={mode ?? ''} onChange={(e) => setMode((e.target.value || undefined) as GameMode | undefined)}>
            <NativeSelectOption value="">Все режимы</NativeSelectOption>
            {GAME_MODES.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {MODE_NAMES[value]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      {query.isPending && <Skeleton className="h-40 w-full" />}
      {query.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>Не удалось загрузить таблицу.</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Повторить
          </Button>
        </div>
      )}
      {query.data && players.length === 0 && (
        <p className="text-muted-foreground">Пока никто не набрал очков. Станьте первым.</p>
      )}
      {players.length > 0 && <Players players={players} />}
    </div>
  );
}
