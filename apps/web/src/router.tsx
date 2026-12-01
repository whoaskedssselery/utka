import { createRootRoute, createRoute, createRouter, Link } from '@tanstack/react-router';
import { RootLayout } from '@/layout/RootLayout';
import { HomePage } from '@/pages/HomePage';
import { SoonPage } from '@/pages/SoonPage';

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: () => (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold">Такой страницы нет</h1>
      <Link to="/" className="underline underline-offset-4">
        Вернуться к ленте
      </Link>
    </section>
  ),
});

const page = <TPath extends string>(path: TPath, title: string, text: string) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    component: () => <SoonPage title={title} text={text} />,
  });

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: '/', component: HomePage }),
  page('/game', 'Игра', 'Режимы «Угадай источник», «Угадай рубрику» и «Правда или фейк» пока в разработке.'),
  page('/favorites', 'Избранное', 'Сохранённые новости появятся здесь после входа.'),
  page('/leaderboard', 'Лидеры', 'Таблица лидеров заполнится, когда заработает игра.'),
  page('/login', 'Вход', 'Вход и регистрация пока в разработке.'),
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
