import { createRootRoute, createRoute, createRouter, Link, type RouterHistory } from '@tanstack/react-router';
import { newsQuerySchema } from '@utka/shared';
import { RootLayout } from '@/layout/RootLayout';
import { FavoritesPage } from '@/pages/FavoritesPage';
import { FeedPage } from '@/pages/FeedPage';
import { LoginPage } from '@/pages/LoginPage';
import { SoonPage } from '@/pages/SoonPage';

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: () => (
    <div className="space-y-4">
      <h1 className="font-heading text-3xl font-bold">Такой страницы нет</h1>
      <Link to="/" className="underline underline-offset-4">
        Вернуться к ленте
      </Link>
    </div>
  ),
});

// a hand-edited address with unknown values falls back to "no filter"
const { source, category } = newsQuerySchema.shape;
const parseFilters = (search: Record<string, unknown>) => ({
  source: source.safeParse(search.source).data,
  category: category.safeParse(search.category).data,
});

const routeTree = rootRoute.addChildren([
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: FeedPage,
    validateSearch: (search): Partial<ReturnType<typeof parseFilters>> => parseFilters(search),
  }),
  createRoute({ getParentRoute: () => rootRoute, path: '/favorites', component: FavoritesPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/login', component: LoginPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/game',
    component: () => <SoonPage title="Игра" text="Игровые режимы пока в разработке." />,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/leaderboard',
    component: () => <SoonPage title="Лидеры" text="Таблица появится вместе с игрой." />,
  }),
]);

export function createAppRouter(history?: RouterHistory) {
  return createRouter({ routeTree, ...(history && { history }), scrollRestoration: true });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
