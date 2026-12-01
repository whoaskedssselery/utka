import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { guest, mockApi, newsItem, renderApp, signedIn } from './utils';

const page = (items: unknown[], nextCursor: string | null = null) => ({ body: { items, nextCursor } });

describe('news feed', () => {
  it('lists news with a link to the publisher', async () => {
    mockApi({ ...guest, 'GET /news': page([newsItem(1)]) });
    renderApp();

    const link = await screen.findByRole('link', { name: 'Новость 1' });
    expect(link.getAttribute('href')).toBe('https://example.com/1');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(screen.getByText('Анонс первой новости')).toBeTruthy();
  });

  it('loads the next page on demand', async () => {
    mockApi({
      ...guest,
      'GET /news?limit=20': page([newsItem(1)], 'abc'),
      'GET /news?limit=20&cursor=abc': page([newsItem(2)]),
    });
    renderApp();

    await userEvent.click(await screen.findByRole('button', { name: 'Показать ещё' }));

    expect(await screen.findByRole('link', { name: 'Новость 2' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Показать ещё' })).toBeNull();
  });

  it('asks the server for the chosen source', async () => {
    const calls = mockApi({ ...guest, 'GET /news': page([]) });
    renderApp();

    await userEvent.selectOptions(await screen.findByLabelText('Источник'), 'habr');

    await waitFor(() => expect(calls).toContain('GET /news?limit=20&source=habr'));
    expect(await screen.findByText(/По этим фильтрам новостей нет/)).toBeTruthy();
  });

  it('offers a retry when loading fails', async () => {
    mockApi({ ...guest, 'GET /news': { status: 500 } });
    renderApp();

    expect(await screen.findByRole('button', { name: 'Повторить' })).toBeTruthy();
  });

  it('sends a guest to sign in instead of saving', async () => {
    mockApi({ ...guest, 'GET /news': page([newsItem(1)]) });
    renderApp();

    const link = await screen.findByRole('link', { name: 'Войдите, чтобы сохранить' });
    expect(link.getAttribute('href')).toBe('/login');
  });

  it('saves a news item and marks it', async () => {
    let saved: string[] = [];
    const calls = mockApi({
      ...signedIn,
      'GET /news': page([newsItem(1)]),
      'GET /favorites/ids': () => ({ body: { ids: saved } }),
      [`PUT /favorites/${newsItem(1).id}`]: () => {
        saved = [newsItem(1).id];
        return { status: 204 };
      },
    });
    renderApp();

    const button = await screen.findByRole('button', { name: 'Сохранить' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(button);

    await waitFor(() => expect(screen.getByRole('button', { name: 'Убрать из избранного' })).toBeTruthy());
    expect(calls).toContain(`PUT /favorites/${newsItem(1).id}`);
  });
});
