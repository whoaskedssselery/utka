import { CATEGORY_NAMES, type GameMode } from '@utka/shared';
import { Check, X } from 'lucide-react';
import { ApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { FavoriteButton } from '@/features/news/FavoriteButton';
import { Duck, type Mood } from './Duck';
import { useAnswer, useQuestion } from './queries';

const OPTION_NAMES: Record<string, string> = {
  ...CATEGORY_NAMES,
  real: 'Правда',
  fake: 'Фейк',
};

const PROMPTS: Record<GameMode, string> = {
  ending: 'Чем заканчивается заголовок?',
  category: 'Из какой это рубрики?',
  fake: 'Настоящий это заголовок? В учебных целях заголовок может быть изменён.',
};

function verdict(correct: boolean, mode: GameMode, answer: string): string {
  const head = correct ? 'Верно!' : 'Мимо.';
  if (mode === 'fake') return `${head} ${answer === 'real' ? 'Это настоящий заголовок.' : 'Это фейк: число изменено.'}`;
  if (mode === 'ending') return `${head} Настоящий конец: «${answer}».`;
  return `${head} Это ${OPTION_NAMES[answer]}.`;
}

/** The words rise into place one after another; screen readers get the sentence whole. */
function Question({ title }: { title: string }) {
  const long = title.length > 70;
  return (
    <h2
      className={`question ${long ? 'question-long' : ''}`}
    >
      <span className="sr-only">{title}</span>
      <span aria-hidden="true">
        {title.split(' ').map((word, i) => (
          <span key={`${title}-${i}`}>
            <span className="word" style={{ '--i': i } as React.CSSProperties}>
              <span>{word}</span>
            </span>{' '}
          </span>
        ))}
      </span>
    </h2>
  );
}

/** Moves the keyboard to «next» without scrolling the verdict and the streak away. */
const keepPlace = (button: HTMLButtonElement | null) => button?.focus({ preventScroll: true });

export function Round({ mode }: { mode: GameMode }) {
  const question = useQuestion(mode);
  const answer = useAnswer();
  const result = answer.data;
  const mood: Mood = !result ? 'waiting' : result.correct ? 'right' : 'wrong';

  const body = () => {
    if (question.isError) {
      const empty = question.error instanceof ApiError && question.error.status === 404;
      return (
        <div role="alert" className="space-y-4">
          <p className="text-xl">
            {empty
              ? 'Вопросы в этом режиме закончились. Новые появятся вместе со свежими новостями.'
              : 'Не удалось получить вопрос.'}
          </p>
          <Button variant="outline" className="answer" onClick={() => void question.refetch()}>
            Повторить
          </Button>
        </div>
      );
    }

    if (!question.data || question.isFetching) {
      return (
        <div role="status" aria-label="Загружаем вопрос" className="max-w-2xl space-y-4">
          <Skeleton className="h-12 w-full bg-foreground/10" />
          <Skeleton className="h-12 w-2/3 bg-foreground/10" />
          <Skeleton className="h-16 w-full bg-foreground/10" />
        </div>
      );
    }

    const { id, title, options } = question.data;
    const next = () => {
      answer.reset();
      void question.refetch();
    };

    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <p className="text-lg font-medium">{PROMPTS[mode]}</p>
          <Question title={title} />
        </div>

        {/* endings are phrases of any length: each button is as wide as its own */}
        <div className={`max-w-2xl gap-3 ${mode === 'ending' ? 'flex flex-col items-start sm:flex-row sm:flex-wrap' : 'grid sm:grid-cols-2'}`}>
          {options.map((option) => {
            const right = result?.correctAnswer === option;
            const chosenWrong = result && !right && answer.variables?.answer === option;
            return (
              <Button
                key={option}
                variant="outline"
                className={`answer ${mode === 'ending' ? 'sm:w-auto!' : ''} ${right ? 'answer-right' : chosenWrong ? 'answer-wrong' : ''}`}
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
            <p className="font-medium">Ответ не отправился. Выберите ещё раз или возьмите новый вопрос.</p>
            <Button variant="outline" onClick={next}>
              Новый вопрос
            </Button>
          </div>
        )}

        {result && (
          <div className="max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p role="status" className="text-2xl font-bold md:text-3xl">
                {verdict(result.correct, mode, result.correctAnswer)}
              </p>
              <Button ref={keepPlace} variant="outline" className="answer w-full! sm:w-auto!" onClick={next}>
                Следующий вопрос
              </Button>
            </div>
            <div className="flex items-start gap-3">
              <p className="min-w-0 flex-1 text-lg break-words">
                Оригинал:{' '}
                <a
                  href={result.news.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium underline decoration-2 underline-offset-4"
                >
                  {result.news.title}
                </a>
              </p>
              <FavoriteButton newsId={result.news.id} />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="relative z-[1] min-w-0 lg:pr-[min(36vw,28rem)]">{body()}</div>
      <Duck mood={mood} />
    </>
  );
}
