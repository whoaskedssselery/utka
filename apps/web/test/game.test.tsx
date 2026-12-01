import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { guest, mockApi, newsItem, renderApp, signedIn } from './utils';

const id = '00000000-0000-4000-8000-0000000000bb';
const stats = { score: 0, answered: 0, streak: 0, bestStreak: 0 };
const base = { ...signedIn, 'GET /game/stats': { body: stats }, 'GET /favorites/ids': { body: { ids: [] } } };

describe('game page', () => {
  it('asks a guest to sign in', async () => {
    const calls = mockApi({ ...guest });
    renderApp('/game');

    expect(await screen.findByText(/Войдите, чтобы играть/)).toBeTruthy();
    expect(calls.some((c) => c.includes('/game/questions'))).toBe(false);
  });

  it('shows the result with the original after an answer and moves on', async () => {
    let asked = 0;
    mockApi({
      ...base,
      'POST /game/questions': () => ({
        body: { id, mode: 'ending', title: `Заголовок ${++asked}`, options: ['за газон', 'за парковку', 'за унитазы'] },
      }),
      [`POST /game/questions/${id}/answer`]: {
        body: {
          correct: false,
          correctAnswer: 'за парковку',
          news: newsItem(1),
          stats: { score: 0, answered: 1, streak: 0, bestStreak: 0 },
        },
      },
    });
    renderApp('/game');

    await userEvent.click(await screen.findByRole('button', { name: 'за газон' }));

    expect((await screen.findByRole('status')).textContent).toContain('Мимо. Настоящий конец: «за парковку».');
    expect(screen.getByRole('link', { name: 'Новость 1' }).getAttribute('href')).toBe('https://example.com/1');
    expect((screen.getByRole('button', { name: 'за парковку' }) as HTMLButtonElement).disabled).toBe(true);
    expect(document.activeElement?.textContent).toBe('Следующий вопрос');

    await userEvent.click(screen.getByRole('button', { name: 'Следующий вопрос' }));
    expect(await screen.findByText('Заголовок 2')).toBeTruthy();
  });

  it('switches modes and names the fake options', async () => {
    mockApi({
      ...base,
      'POST /game/questions': (init) => {
        const { mode } = JSON.parse(String(init.body));
        return {
          body: { id, mode, title: `Режим ${mode}`, options: mode === 'fake' ? ['real', 'fake'] : ['tass'] },
        };
      },
    });
    renderApp('/game');

    await userEvent.click(await screen.findByRole('button', { name: 'Правда или фейк' }));

    expect(await screen.findByText('Режим fake')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Правда' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Фейк' })).toBeTruthy();
    expect(screen.getByText(/заголовок может быть изменён/i)).toBeTruthy();
  });

  it('says when the questions have run out', async () => {
    mockApi({ ...base, 'POST /game/questions': { status: 404 } });
    renderApp('/game');

    expect(await screen.findByText(/Вопросы в этом режиме закончились/)).toBeTruthy();
  });
});

describe('leaderboard page', () => {
  it('lists players in order and filters by mode', async () => {
    const calls = mockApi({
      ...guest,
      'GET /game/leaderboard?limit=20': { body: { items: [{ username: 'anna', score: 3, answered: 4 }] } },
      'GET /game/leaderboard?limit=20&mode=fake': { body: { items: [] } },
    });
    renderApp('/leaderboard');

    const row = (await screen.findByText('anna')).closest('tr')!;
    expect(row.textContent).toBe('1anna375%');

    await userEvent.selectOptions(screen.getByLabelText('Режим'), 'fake');
    await waitFor(() => expect(calls).toContain('GET /game/leaderboard?limit=20&mode=fake'));
    expect(await screen.findByText(/Пока никто не набрал очков/)).toBeTruthy();
  });
});
