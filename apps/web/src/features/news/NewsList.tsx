import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { CATEGORY_NAMES, PAGE_LIMIT, SOURCE_NAMES, type NewsItem, type NewsPage } from '@utka/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhen } from '@/lib/format';
import { FavoriteButton } from './FavoriteButton';
import { usePeek } from './Peek';
import { reportRead } from './queries';

function Meta({ news }: { news: NewsItem }) {
  return (
    <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground tabular-nums">
      <span className="font-semibold text-foreground">{SOURCE_NAMES[news.source]}</span>
      <span>{CATEGORY_NAMES[news.category]}</span>
      <time dateTime={news.publishedAt}>{formatWhen(news.publishedAt)}</time>
    </p>
  );
}

/** The headline link covers its whole block, so anywhere there opens the article. */
function Headline({ news, className }: { news: NewsItem; className: string }) {
  return (
    <h2 className={className}>
      <a
        href={news.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => reportRead(news.id)}
        className="after:absolute after:inset-0"
      >
        {news.title}
      </a>
    </h2>
  );
}

function Picture({ url, className, eager = false }: { url: string; className: string; eager?: boolean }) {
  return <img src={url} alt="" loading={eager ? 'eager' : 'lazy'} referrerPolicy="no-referrer" className={className} />;
}

/** The freshest item, set large. */
function Lead({ news }: { news: NewsItem }) {
  return (
    <article
      className={`rise group relative grid items-end gap-x-12 gap-y-6 border-b border-foreground py-10 ${
        news.imageUrl ? 'md:grid-cols-[1.35fr_1fr]' : ''
      }`}
    >
      <div className="min-w-0 space-y-4">
        <Meta news={news} />
        <Headline
          news={news}
          className={`lead-title text-4xl leading-[1.06] font-extrabold tracking-[-0.03em] text-balance break-words ${
            news.imageUrl ? 'md:text-6xl' : 'max-w-[28ch] md:text-5xl'
          }`}
        />
        {news.summary && <p className="line-clamp-3 max-w-[60ch] break-words text-muted-foreground">{news.summary}</p>}
        <div className="relative z-[1] w-fit">
          <FavoriteButton newsId={news.id} />
        </div>
      </div>
      {news.imageUrl && (
        <div className="aspect-[4/3] overflow-hidden bg-muted">
          <Picture
            eager
            url={news.imageUrl}
            className="size-full object-cover transition-transform duration-1000 ease-(--out) group-hover:scale-105"
          />
        </div>
      )}
    </article>
  );
}

function Row({ news, order, peek }: { news: NewsItem; order: number; peek: ReturnType<typeof usePeek> }) {
  return (
    <li className="news-row rise relative border-b" style={{ '--i': order } as React.CSSProperties}>
      <article
        className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-2 py-5 md:grid-cols-[1fr_auto]"
        onPointerEnter={(event) => event.pointerType === 'mouse' && peek.show(news.imageUrl)}
        onPointerLeave={peek.hide}
      >
        <div className="min-w-0 space-y-2">
          <Meta news={news} />
          <Headline news={news} className="news-title text-xl leading-snug text-pretty break-words md:text-3xl" />
          {news.summary && <p className="line-clamp-1 max-w-[75ch] break-words text-muted-foreground">{news.summary}</p>}
        </div>
        <div className="relative z-[1] flex flex-col items-end gap-2 self-center">
          {/* without a pointer to hover with, the picture sits in the row */}
          {news.imageUrl && <Picture url={news.imageUrl} className="h-16 w-20 bg-muted object-cover pointer-fine:hidden" />}
          <FavoriteButton newsId={news.id} />
        </div>
      </article>
    </li>
  );
}

interface Props {
  query: UseInfiniteQueryResult<InfiniteData<NewsPage>>;
  empty: string;
}

export function NewsList({ query, empty }: Props) {
  const peek = usePeek();

  if (query.isPending) {
    return (
      <div role="status" aria-label="Загружаем новости" className="space-y-8 py-8">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="space-y-3">
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const failed = query.isError && (
    <div role="alert" className="flex flex-wrap items-center gap-3 py-8">
      <p>Не удалось загрузить новости.</p>
      <Button
        variant="outline"
        onClick={() => void (items.length ? query.fetchNextPage() : query.refetch())}
      >
        Повторить
      </Button>
    </div>
  );

  const [first, ...rest] = items;
  if (!first) return failed || <p className="py-8 text-muted-foreground">{empty}</p>;

  return (
    <>
      <Lead key={first.id} news={first} />
      <ul className="news-list">
        {rest.map((news, i) => (
          // each loaded page starts its own short cascade
          <Row key={news.id} news={news} order={Math.min((i + 1) % PAGE_LIMIT.default, 9)} peek={peek} />
        ))}
      </ul>
      {peek.node}
      {failed}
      {query.hasNextPage && !query.isError && (
        <Button
          variant="outline"
          size="lg"
          className="mt-8 h-14 w-full text-lg"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? 'Загружаем…' : 'Показать ещё'}
        </Button>
      )}
    </>
  );
}
