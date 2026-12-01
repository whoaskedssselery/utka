import { Link } from '@tanstack/react-router';
import { Bookmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/useAuth';
import { useFavoriteIds, useToggleFavorite } from './queries';

export function FavoriteButton({ newsId }: { newsId: string }) {
  const me = useMe();
  const ids = useFavoriteIds(Boolean(me.data));
  const toggle = useToggleFavorite();

  if (me.data === null) {
    return (
      <Button asChild variant="ghost" size="icon-lg">
        <Link to="/login" aria-label="Войдите, чтобы сохранить">
          <Bookmark aria-hidden="true" />
        </Link>
      </Button>
    );
  }

  const saved = ids.data?.has(newsId) ?? false;
  return (
    <span className="flex flex-col items-end">
      <Button
        variant="ghost"
        size="icon-lg"
        aria-pressed={saved}
        aria-label={saved ? 'Убрать из избранного' : 'Сохранить'}
        disabled={!ids.data || toggle.isPending}
        onClick={() => toggle.mutate({ id: newsId, saved })}
      >
        <Bookmark aria-hidden="true" className={saved ? 'fill-primary' : undefined} />
      </Button>
      {toggle.isError && (
        <span role="alert" className="text-xs text-destructive">
          Не сохранилось
        </span>
      )}
    </span>
  );
}
