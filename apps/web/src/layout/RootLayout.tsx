import { Link, Outlet } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { useMe, useSignOut } from '@/features/auth/useAuth';

const NAV = [
  { to: '/', label: 'Лента' },
  { to: '/game', label: 'Игра' },
  { to: '/favorites', label: 'Избранное' },
  { to: '/leaderboard', label: 'Лидеры' },
  { to: '/stats', label: 'Цифры' },
] as const;

function Account() {
  const me = useMe();
  const signOut = useSignOut();

  if (me.data) {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate text-sm font-medium">{me.data.username}</span>
        <Button variant="outline" onClick={() => signOut.mutate()} disabled={signOut.isPending}>
          Выйти
        </Button>
      </div>
    );
  }
  return me.data === null ? (
    <Button asChild variant="outline">
      <Link to="/login">Войти</Link>
    </Button>
  ) : null;
}

export function RootLayout() {
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:bg-primary focus:p-3">
        К содержимому
      </a>
      <header className="border-b-2 border-foreground">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 px-4">
          <Link to="/" className="font-heading py-3 text-2xl font-extrabold">
            Утка<span aria-hidden="true" className="ml-0.5 inline-block size-2 rounded-full bg-primary" />
          </Link>
          <div className="ml-auto sm:order-last">
            <Account />
          </div>
          <nav aria-label="Основная" className="flex w-full justify-between gap-x-2 sm:w-auto sm:gap-x-5 sm:justify-start">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="border-b-4 border-transparent py-3 text-muted-foreground hover:text-foreground"
                activeProps={{ className: 'border-primary! font-medium text-foreground!' }}
                activeOptions={{ exact: item.to === '/', includeSearch: false }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
