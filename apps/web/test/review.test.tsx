import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { guest, mockApi, newsItem, renderApp, signedIn } from './utils';

const empty = { body: { items: [], nextCursor: null } };

describe('review fixes', () => {
  it('announces that the question is loading', async () => {
    mockApi({
      ...signedIn,
      'GET /game/stats': { body: { score: 0, answered: 0, streak: 0, bestStreak: 0 } },
      'POST /game/questions': () => new Promise(() => {}) as never,
    });
    renderApp('/game');

    expect(await screen.findByRole('status', { name: 'Загружаем вопрос' })).toBeTruthy();
  });

  it('does not open the sign in page with the circle of the game', async () => {
    mockApi({ ...guest, 'GET /news': empty });
    renderApp();
    document.documentElement.dataset.to = 'game';

    await userEvent.click(await screen.findByRole('link', { name: 'Войти' }));

    expect(document.documentElement.dataset.to).toBe('page');
  });

  it('loads the picture of the first story right away', async () => {
    mockApi({
      ...guest,
      'GET /news': { body: { items: [{ ...newsItem(1), imageUrl: 'https://example.com/a.jpg' }], nextCursor: null } },
    });
    const { container } = renderApp();
    await screen.findByRole('link', { name: 'Новость 1' });

    expect(container.querySelector('img')!.getAttribute('loading')).toBe('eager');
  });
});

describe('news rows', () => {
  it('does not bring up a picture when the pointer is over a headline', async () => {
    const withPicture = (n: number) => ({ ...newsItem(n), imageUrl: `https://example.com/${n}.jpg` });
    mockApi({ ...guest, 'GET /news': { body: { items: [withPicture(1), withPicture(2)], nextCursor: null } } });
    const { container } = renderApp();
    const link = await screen.findByRole('link', { name: 'Новость 2' });
    const before = container.querySelectorAll('img').length;

    await userEvent.hover(link);

    expect(container.querySelectorAll('img').length).toBe(before);
  });
});
