import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { CATEGORY_NAMES, SOURCE_NAMES, type NewsItem, type NewsPage } from '@utka/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhen } from '@/lib/format';
import { FavoriteButton } from './FavoriteButton';
import { reportRead } from './queries';

function NewsRow({ news }: { news: NewsItem }) {
  return (
    <article className="flex gap-4 py-5">
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="text-sm text-muted-foreground">
          {SOURCE_NAMES[news.source]} · {CATEGORY_NAMES[news.category]} ·{' '}
          <time dateTime={news.publishedAt}>{formatWhen(news.publishedAt)}</time>
        </p>
        <h2 className="font-heading text-xl leading-snug font-semibold text-pretty break-words">
          <a
            href={news.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => reportRead(news.id)}
            className="decoration-primary decoration-2 underline-offset-4 hover:underline"
          >
            {news.title}
          </a>
        </h2>
        {news.summary && <p className="line-clamp-3 break-words text-foreground/80">{news.summary}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        {news.imageUrl && (
          <img
            src={news.imageUrl}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            width={112}
            height={84}
            className="h-16 w-20 rounded-md bg-muted object-cover sm:h-21 sm:w-28"
          />
        )}
        <FavoriteButton newsId={news.id} />
      </div>
    </article>
  );
}

interface Props {
  query: UseInfiniteQueryResult<InfiniteData<NewsPage>>;
  empty: string;
}

export function NewsList({ query, empty }: Props) {
  if (query.isPending) {
    return (
      <div role="status" aria-label="Загружаем новости" className="space-y-6 py-5">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const failed = query.isError && (
    <div role="alert" className="flex flex-wrap items-center gap-3 py-5">
      <p>Не удалось загрузить новости.</p>
      <Button
        variant="outline"
        onClick={() => void (items.length ? query.fetchNextPage() : query.refetch())}
      >
        Повторить
      </Button>
    </div>
  );

  if (!items.length) return failed || <p className="py-5 text-muted-foreground">{empty}</p>;

  return (
    <>
      <div className="divide-y">
        {items.map((news) => (
          <NewsRow key={news.id} news={news} />
        ))}
      </div>
      {failed}
      {query.hasNextPage && !query.isError && (
        <Button
          variant="outline"
          size="lg"
          className="mt-4 w-full"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? 'Загружаем…' : 'Показать ещё'}
        </Button>
      )}
    </>
  );
}
