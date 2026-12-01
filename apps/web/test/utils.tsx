import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, render } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { App } from '@/App';
import { createAppRouter } from '@/router';

type Reply = { status?: number; body?: unknown };
type Handler = Reply | ((init: RequestInit) => Reply);

/** Replaces fetch. Keys look like "GET /news"; anything not listed answers 404. */
export function mockApi(routes: Record<string, Handler>) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const key = `${init.method ?? 'GET'} ${input.replace('/api/v1', '')}`;
    calls.push(key);
    const handler = routes[key] ?? routes[key.split('?')[0]!];
    const reply = typeof handler === 'function' ? handler(init) : (handler ?? { status: 404 });
    const status = reply.status ?? 200;
    return new Response(status === 204 ? null : JSON.stringify(reply.body ?? {}), { status });
  });
  return calls;
}

export function renderApp(path = '/') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  return render(<App queryClient={queryClient} router={router} />);
}

export const newsItem = (n: number) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  source: 'tass',
  url: `https://example.com/${n}`,
  title: `Новость ${n}`,
  summary: n === 1 ? 'Анонс первой новости' : null,
  category: 'economy',
  imageUrl: null,
  publishedAt: '2026-12-01T10:00:00.000Z',
});

export const guest = { 'GET /auth/me': { status: 401 } };
export const signedIn = {
  'GET /auth/me': { body: { id: '00000000-0000-4000-8000-0000000000aa', username: 'roma' } },
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
