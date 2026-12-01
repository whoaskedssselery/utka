import { Link, Outlet } from '@tanstack/react-router';

const NAV = [
  { to: '/', label: 'Лента' },
  { to: '/game', label: 'Игра' },
  { to: '/favorites', label: 'Избранное' },
  { to: '/leaderboard', label: 'Лидеры' },
  { to: '/login', label: 'Вход' },
] as const;

export function RootLayout() {
  return (
    <div className="min-h-dvh">
      <header className="border-b">
        <nav aria-label="Основная" className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-5 px-4 py-2">
          <Link to="/" className="mr-auto py-2 text-lg font-semibold">
            Утка
          </Link>
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="py-2 text-muted-foreground underline-offset-8 hover:text-foreground"
              activeProps={{ className: 'text-foreground underline' }}
              activeOptions={{ exact: item.to === '/' }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
