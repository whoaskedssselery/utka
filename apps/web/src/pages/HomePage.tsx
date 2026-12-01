import { useQuery } from '@tanstack/react-query';
import { fetchHealth } from '@/api/health';
import { Button } from '@/components/ui/button';

export function HomePage() {
  const health = useQuery({ queryKey: ['health'], queryFn: ({ signal }) => fetchHealth(signal), retry: 1 });
  const up = health.data?.status === 'ok';

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold text-balance">Лента новостей</h1>
      <p className="text-muted-foreground">Новости появятся здесь, когда заработает сбор из RSS.</p>
      <div role="status" className="space-y-3">
        {health.isPending && <p>Проверяем связь с сервером…</p>}
        {!health.isPending && up && <p>Сервер и база данных работают.</p>}
        {!health.isPending && !up && (
          <>
            <p className="text-destructive">
              {health.data ? 'База данных недоступна.' : 'Сервер не отвечает.'}
            </p>
            <Button variant="outline" onClick={() => void health.refetch()} disabled={health.isFetching}>
              Проверить ещё раз
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
