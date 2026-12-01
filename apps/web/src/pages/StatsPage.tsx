import { useQuery } from '@tanstack/react-query';
import { analyticsSchema, CATEGORY_NAMES, MODE_NAMES, SOURCE_NAMES, type Analytics } from '@utka/shared';
import type { ReactNode } from 'react';
import { api } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { reportRead } from '@/features/news/queries';

const TOTALS: [keyof Analytics['totals'], string][] = [
  ['news', 'новостей собрано'],
  ['reads', 'открытий новостей'],
  ['favorites', 'в избранном'],
  ['answers', 'ответов в игре'],
  ['users', 'пользователей'],
];

function Block({ title, head, rows }: { title: string; head: string[]; rows: [string, ...ReactNode[]][] }) {
  return (
    <section className="space-y-2">
      <h2 className="text-2xl font-bold md:text-3xl">{title}</h2>
      <Table className="text-base tabular-nums md:text-lg [&_td]:py-3">
        <TableHeader>
          <TableRow>
            {head.map((name) => (
              <TableHead key={name}>{name}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([key, ...cells]) => (
            <TableRow key={key}>
              <TableCell>{key}</TableCell>
              {cells.map((cell, i) => (
                <TableCell key={head[i + 1]}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}

export function StatsPage() {
  const query = useQuery({ queryKey: ['analytics'], queryFn: ({ signal }) => api('/analytics', analyticsSchema, { signal }) });
  const data = query.data;

  return (
    <div className="shell max-w-4xl space-y-12 pb-24">
      <h1 className="page-title">Цифры</h1>
      {query.isPending && <Skeleton className="h-48 w-full" />}
      {query.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>Не удалось загрузить статистику.</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Повторить
          </Button>
        </div>
      )}
      {data && (
        <>
          <dl className="flex flex-wrap gap-x-12 gap-y-6">
            {TOTALS.map(([key, label]) => (
              <div key={key} className="flex flex-col-reverse">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-4xl font-black tracking-[-0.03em] tabular-nums md:text-6xl">{data.totals[key]}</dd>
              </div>
            ))}
          </dl>

          <section className="space-y-2">
            <h2 className="text-2xl font-bold md:text-3xl">Что открывают чаще</h2>
            {data.topRead.length === 0 && <p className="text-muted-foreground">Пока ни одной открытой новости.</p>}
            <ol className="list-decimal space-y-2 pl-5">
              {data.topRead.map(({ news, reads }) => (
                <li key={news.id} className="break-words">
                  <a href={news.url} target="_blank" rel="noopener noreferrer" onClick={() => reportRead(news.id)} className="underline decoration-primary decoration-2 underline-offset-4">
                    {news.title}
                  </a>{' '}
                  <span className="text-muted-foreground">
                    {SOURCE_NAMES[news.source]}, открытий: {reads}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <Block title="Источники" head={['Источник', 'Новостей', 'Открытий']} rows={data.bySource.map((r) => [SOURCE_NAMES[r.source], r.news, r.reads])} />
          <Block title="Рубрики" head={['Рубрика', 'Новостей', 'Открытий']} rows={data.byCategory.map((r) => [CATEGORY_NAMES[r.category], r.news, r.reads])} />
          {data.accuracy.length > 0 && (
            <Block title="Как угадывают" head={['Режим', 'Ответов', 'Верных']} rows={data.accuracy.map((r) => [MODE_NAMES[r.mode], r.answered, `${Math.round((r.correct / r.answered) * 100)}%`])} />
          )}
        </>
      )}
    </div>
  );
}
