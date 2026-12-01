import { createRootRoute, createRoute, createRouter, Link, type RouterHistory } from '@tanstack/react-router';
import { newsQuerySchema } from '@utka/shared';
import { RootLayout } from '@/layout/RootLayout';
import { FavoritesPage } from '@/pages/FavoritesPage';
import { FeedPage } from '@/pages/FeedPage';
import { GamePage } from '@/pages/GamePage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';
import { LoginPage } from '@/pages/LoginPage';
import { StatsPage } from '@/pages/StatsPage';

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: () => (
    <div className="shell space-y-4 py-12">
      <h1 className="text-5xl font-black tracking-[-0.03em]">Такой страницы нет</h1>
      <Link to="/" className="underline underline-offset-4">
        Вернуться к ленте
      </Link>
    </div>
  ),
});

// a hand-edited address with unknown values falls back to "no filter"
const { source, category, q } = newsQuerySchema.shape;
const parseFilters = (search: Record<string, unknown>) => ({
  source: source.safeParse(search.source).data,
  category: category.safeParse(search.category).data,
  q: q.safeParse(search.q).data || undefined,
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
  createRoute({ getParentRoute: () => rootRoute, path: '/game', component: GamePage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/leaderboard', component: LeaderboardPage }),
  createRoute({ getParentRoute: () => rootRoute, path: '/stats', component: StatsPage }),
]);

export function createAppRouter(history?: RouterHistory) {
  return createRouter({ routeTree, ...(history && { history }), scrollRestoration: true });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
