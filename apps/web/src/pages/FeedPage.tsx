import { useNavigate, useSearch } from '@tanstack/react-router';
import { CATEGORIES, CATEGORY_NAMES, SOURCE_NAMES, SOURCES } from '@utka/shared';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { NewsList } from '@/features/news/NewsList';
import { useNews, type FeedFilters } from '@/features/news/queries';

interface FilterProps<T extends string> {
  id: string;
  label: string;
  all: string;
  value: T | undefined;
  options: readonly T[];
  names: Record<T, string>;
  onChange: (value: T | undefined) => void;
}

function Filter<T extends string>({ id, label, all, value, options, names, onChange }: FilterProps<T>) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect id={id} value={value ?? ''} onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}>
        <NativeSelectOption value="">{all}</NativeSelectOption>
        {options.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {names[option]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}

export function FeedPage() {
  const filters: FeedFilters = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });
  const query = useNews(filters);
  const set = (next: FeedFilters) => void navigate({ search: { ...filters, ...next }, replace: true });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4">
        <h1 className="font-heading text-3xl font-bold">Лента</h1>
        <div className="flex flex-wrap gap-3">
          <Filter id="source" label="Источник" all="Все источники" value={filters.source} options={SOURCES} names={SOURCE_NAMES} onChange={(source) => set({ source })} />
          <Filter id="category" label="Рубрика" all="Все рубрики" value={filters.category} options={CATEGORIES} names={CATEGORY_NAMES} onChange={(category) => set({ category })} />
        </div>
      </div>
      <form
        role="search"
        className="flex gap-2 pt-4"
        onSubmit={(event) => {
          event.preventDefault();
          const text = String(new FormData(event.currentTarget).get('q') ?? '').trim();
          set({ q: text || undefined });
        }}
      >
        {/* the key refills the field when the address changes, e.g. on «back» */}
        <Input key={filters.q ?? ''} type="search" name="q" maxLength={100} defaultValue={filters.q} placeholder="Слово из заголовка" aria-label="Поиск по заголовкам" className="h-11" />
        <Button type="submit" variant="outline" size="lg" className="h-11">
          <Search aria-hidden="true" />
          Найти
        </Button>
      </form>
      <NewsList
        query={query}
        empty={
          filters.source || filters.category || filters.q
            ? 'По этим фильтрам новостей нет. Попробуйте другие.'
            : 'Новости ещё не собраны. Загляните через несколько минут.'
        }
      />
    </>
  );
}
