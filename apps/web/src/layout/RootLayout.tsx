import { Link, Outlet, useRouterState } from '@tanstack/react-router';
import { useLayoutEffect, useRef, type MouseEvent } from 'react';
import { Button } from '@/components/ui/button';
import { useMe, useSignOut } from '@/features/auth/useAuth';
import { Logo } from './Logo';
import { MacScrollbar } from './MacScrollbar';

const NAV = [
  { to: '/', label: 'Лента' },
  { to: '/game', label: 'Игра' },
  { to: '/favorites', label: 'Избранное' },
  { to: '/leaderboard', label: 'Лидеры' },
  { to: '/stats', label: 'Цифры' },
] as const;

/** Remembers where the press happened, so that the game can open as a circle from that spot. */
function aim(to: string, event: MouseEvent) {
  const root = document.documentElement;
  root.dataset.to = to === '/game' ? 'game' : 'page';
  root.style.setProperty('--press-x', `${event.clientX}px`);
  root.style.setProperty('--press-y', `${event.clientY}px`);
}

function Navigation() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const nav = useRef<HTMLElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  // one line that slides to the current page
  useLayoutEffect(() => {
    const place = () => {
      const current = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!bar.current) return;
      bar.current.style.transform = current
        ? `translateX(${current.offsetLeft}px) scaleX(${current.offsetWidth})`
        : 'scaleX(0)';
    };
    place();
    void document.fonts?.ready.then(place);
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, [path]);

  return (
    <nav
      ref={nav}
      aria-label="Основная"
      className="relative flex w-full justify-between gap-x-2 text-[0.9375rem] sm:w-auto sm:justify-start sm:gap-x-7 sm:text-base"
    >
      {NAV.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          viewTransition
          onClick={(event) => aim(item.to, event)}
          className="py-2 font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: 'text-foreground!' }}
          activeOptions={{ exact: item.to === '/', includeSearch: false }}
        >
          {item.label}
        </Link>
      ))}
      <span ref={bar} aria-hidden="true" className="nav-bar" />
    </nav>
  );
}

function Account() {
  const me = useMe();
  const signOut = useSignOut();

  if (me.data) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <span className="truncate font-medium">{me.data.username}</span>
        <Button variant="outline" onClick={() => signOut.mutate()} disabled={signOut.isPending}>
          Выйти
        </Button>
      </div>
    );
  }
  return me.data === null ? (
    <Button asChild variant="outline">
      <Link to="/login" viewTransition>
        Войти
      </Link>
    </Button>
  ) : null;
}

export function RootLayout() {
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-primary focus:p-3">
        К содержимому
      </a>
      <header className="site-header sticky top-0 z-10 bg-background">
        <div className="shell flex flex-wrap items-center gap-x-10 gap-y-1 py-3">
          <Link to="/" aria-label="Утка, на главную" viewTransition onClick={(event) => aim('/', event)}>
            <Logo />
          </Link>
          <div className="ml-auto sm:order-last">
            <Account />
          </div>
          <Navigation />
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <MacScrollbar />
    </div>
  );
}
