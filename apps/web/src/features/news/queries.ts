import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { favoriteIdsSchema, newsPageSchema, PAGE_LIMIT, type Category, type Source } from '@utka/shared';
import { api, apiVoid } from '@/api/client';

export interface FeedFilters {
  source?: Source | undefined;
  category?: Category | undefined;
  q?: string | undefined;
}

function usePages(key: readonly unknown[], path: string, params: Record<string, string | undefined>) {
  return useInfiniteQuery({
    queryKey: [...key, params],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ limit: String(PAGE_LIMIT.default) });
      for (const [name, value] of Object.entries(params)) if (value) query.set(name, value);
      if (pageParam) query.set('cursor', pageParam);
      return api(`${path}?${query}`, newsPageSchema, { signal });
    },
    getNextPageParam: (page) => page.nextCursor,
  });
}

export const useNews = (filters: FeedFilters) =>
  usePages(['news'], '/news', { source: filters.source, category: filters.category, q: filters.q });

export const useFavorites = () => usePages(['favorites', 'list'], '/favorites', {});

export function useFavoriteIds(enabled: boolean) {
  return useQuery({
    queryKey: ['favorites', 'ids'],
    queryFn: ({ signal }) => api('/favorites/ids', favoriteIdsSchema, { signal }),
    enabled,
    select: (data) => new Set(data.ids),
  });
}

export function useToggleFavorite() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) =>
      apiVoid(`/favorites/${id}`, { method: saved ? 'DELETE' : 'PUT' }),
    onSettled: () => client.invalidateQueries({ queryKey: ['favorites'] }),
  });
}

/** Tells the server what gets read. It must never get in the way of opening the article. */
export function reportRead(newsId: string): void {
  // keepalive lets the request finish even if the page is being left
  void apiVoid(`/news/${newsId}/read`, { method: 'POST', keepalive: true }).catch(() => {});
}
