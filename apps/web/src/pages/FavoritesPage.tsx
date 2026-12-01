import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/useAuth';
import { NewsList } from '@/features/news/NewsList';
import { useFavorites } from '@/features/news/queries';

function SavedList() {
  return <NewsList query={useFavorites()} empty="Здесь пусто. Сохраняйте новости из ленты значком закладки." />;
}

export function FavoritesPage() {
  const me = useMe();

  return (
    <>
      <h1 className="font-heading border-b pb-4 text-3xl font-bold">Избранное</h1>
      {me.data && <SavedList />}
      {me.data === null && (
        <div className="space-y-4 py-5">
          <p>Войдите, чтобы увидеть избранное.</p>
          <Button asChild size="lg">
            <Link to="/login">Войти</Link>
          </Button>
        </div>
      )}
      {me.isError && <p role="alert" className="py-5">Сервер не отвечает. Обновите страницу.</p>}
    </>
  );
}
