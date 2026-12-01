import { useNavigate, useSearch } from '@tanstack/react-router';
import { CATEGORIES, CATEGORY_NAMES, SOURCE_NAMES, SOURCES, type Source } from '@utka/shared';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { NewsList } from '@/features/news/NewsList';
import { useNews, type FeedFilters } from '@/features/news/queries';

function Sources({ value, onChange }: { value: Source | undefined; onChange: (value: Source | undefined) => void }) {
  const options: [Source | undefined, string][] = [
    [undefined, 'Все'],
    ...SOURCES.map((source): [Source, string] => [source, SOURCE_NAMES[source]]),
  ];

  return (
    <div role="group" aria-label="Источник" className="flex flex-wrap gap-x-7 gap-y-1">
      {options.map(([source, name]) => (
        <button
          key={name}
          type="button"
          aria-pressed={source === value}
          data-label={name}
          onClick={() => onChange(source)}
          className="weight-tab text-2xl md:text-4xl"
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function FeedPage() {
  const filters: FeedFilters = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });
  const query = useNews(filters);
  const set = (next: FeedFilters) => void navigate({ search: { ...filters, ...next }, replace: true });

  return (
    <div className="shell pb-24">
      <h1 className="sr-only">Лента</h1>
      <div className="space-y-5 border-b border-foreground pt-6 pb-6">
        <Sources value={filters.source} onChange={(source) => set({ source })} />
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <NativeSelect
            aria-label="Рубрика"
            value={filters.category ?? ''}
            onChange={(e) => set({ category: (e.target.value || undefined) as FeedFilters['category'] })}
          >
            <NativeSelectOption value="">Все рубрики</NativeSelectOption>
            {CATEGORIES.map((category) => (
              <NativeSelectOption key={category} value={category}>
                {CATEGORY_NAMES[category]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <form
            role="search"
            className="flex min-w-0 flex-1 basis-64 gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const text = String(new FormData(event.currentTarget).get('q') ?? '').trim();
              set({ q: text || undefined });
            }}
          >
            {/* the key refills the field when the address changes, e.g. on «back» */}
            <Input key={filters.q ?? ''} type="search" name="q" maxLength={100} defaultValue={filters.q} placeholder="Слово из заголовка" aria-label="Поиск по заголовкам" />
            <Button type="submit" variant="outline" size="lg">
              <Search aria-hidden="true" />
              Найти
            </Button>
          </form>
        </div>
      </div>
      {/* a new key replays the entrance when the filters change */}
      <NewsList
        key={JSON.stringify(filters)}
        query={query}
        empty={
          filters.source || filters.category || filters.q
            ? 'По этим фильтрам новостей нет. Попробуйте другие.'
            : 'Новости ещё не собраны. Загляните через несколько минут.'
        }
      />
    </div>
  );
}
