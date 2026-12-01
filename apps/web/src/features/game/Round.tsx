import { CATEGORY_NAMES, SOURCE_NAMES, type GameMode } from '@utka/shared';
import { Check, X } from 'lucide-react';
import { ApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { FavoriteButton } from '@/features/news/FavoriteButton';
import { useAnswer, useQuestion } from './queries';

const OPTION_NAMES: Record<string, string> = {
  ...SOURCE_NAMES,
  ...CATEGORY_NAMES,
  real: 'Правда',
  fake: 'Фейк',
};

const PROMPTS: Record<GameMode, string> = {
  source: 'Кто это написал?',
  category: 'Из какой это рубрики?',
  fake: 'Настоящий это заголовок? В учебных целях заголовок может быть изменён.',
};

function verdict(correct: boolean, mode: GameMode, answer: string): string {
  const head = correct ? 'Верно!' : 'Мимо.';
  if (mode === 'fake') return `${head} ${answer === 'real' ? 'Это настоящий заголовок.' : 'Это фейк: число изменено.'}`;
  return `${head} Это ${OPTION_NAMES[answer]}.`;
}

export function Round({ mode }: { mode: GameMode }) {
  const question = useQuestion(mode);
  const answer = useAnswer();

  if (question.isError) {
    const empty = question.error instanceof ApiError && question.error.status === 404;
    return (
      <div role="alert" className="space-y-3 py-6">
        <p>
          {empty
            ? 'Вопросы в этом режиме закончились. Новые появятся вместе со свежими новостями.'
            : 'Не удалось получить вопрос.'}
        </p>
        <Button variant="outline" onClick={() => void question.refetch()}>
          Повторить
        </Button>
      </div>
    );
  }

  if (!question.data || question.isFetching) {
    return (
      <div aria-label="Загружаем вопрос" className="space-y-3 py-6">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const { id, title, options } = question.data;
  const result = answer.data;
  const next = () => {
    answer.reset();
    void question.refetch();
  };

  return (
    <div className="space-y-6 py-6">
      <div className="space-y-3">
        <p className="text-muted-foreground">{PROMPTS[mode]}</p>
        <h2 className="font-heading text-2xl leading-snug font-semibold text-balance break-words sm:text-3xl">
          {title}
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const right = result?.correctAnswer === option;
          const chosenWrong = result && !right && answer.variables?.answer === option;
          return (
            <Button
              key={option}
              variant="outline"
              size="lg"
              className={`h-12 justify-between text-base disabled:opacity-100 ${
                right ? 'border-foreground bg-primary' : chosenWrong ? 'border-destructive text-destructive' : ''
              }`}
              disabled={answer.isPending || Boolean(result)}
              onClick={() => answer.mutate({ id, answer: option })}
            >
              {OPTION_NAMES[option] ?? option}
              {right && <Check aria-hidden="true" />}
              {chosenWrong && <X aria-hidden="true" />}
            </Button>
          );
        })}
      </div>

      {answer.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p className="text-destructive">Ответ не отправился. Выберите ещё раз или возьмите новый вопрос.</p>
          <Button variant="outline" onClick={next}>
            Новый вопрос
          </Button>
        </div>
      )}

      {result && (
        <div className="space-y-4 border-t pt-4">
          <p role="status" className="text-lg font-medium">
            {verdict(result.correct, mode, result.correctAnswer)}
          </p>
          <div className="flex items-start gap-3">
            <p className="min-w-0 flex-1 break-words">
              Оригинал:{' '}
              <a
                href={result.news.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-primary decoration-2 underline-offset-4"
              >
                {result.news.title}
              </a>
            </p>
            <FavoriteButton newsId={result.news.id} />
          </div>
          <Button size="lg" className="h-11 w-full sm:w-auto" onClick={next} autoFocus>
            Следующий вопрос
          </Button>
        </div>
      )}
    </div>
  );
}
