import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { guest, mockApi, newsItem, renderApp } from './utils';

const empty = { body: { items: [], nextCursor: null } };

describe('feed improvements', () => {
  it('searches titles when the form is sent', async () => {
    const calls = mockApi({ ...guest, 'GET /news': empty });
    renderApp();

    await userEvent.type(await screen.findByRole('searchbox', { name: 'Поиск по заголовкам' }), 'рубль{Enter}');

    await waitFor(() => expect(calls).toContain(`GET /news?limit=20&q=${encodeURIComponent('рубль')}`));
  });

  it('reports that a news item was opened', async () => {
    const calls = mockApi({
      ...guest,
      'GET /news': { body: { items: [newsItem(1)], nextCursor: null } },
      [`POST /news/${newsItem(1).id}/read`]: { status: 204 },
    });
    renderApp();
    const link = await screen.findByRole('link', { name: 'Новость 1' });
    link.addEventListener('click', (event) => event.preventDefault());

    await userEvent.click(link);

    await waitFor(() => expect(calls).toContain(`POST /news/${newsItem(1).id}/read`));
  });
});

describe('statistics page', () => {
  it('shows totals, popular news and accuracy', async () => {
    mockApi({
      ...guest,
      'GET /analytics': {
        body: {
          totals: { news: 897, users: 2, favorites: 1, reads: 3, answers: 4 },
          bySource: [{ source: 'tass', news: 100, reads: 2 }],
          byCategory: [{ category: 'economy', news: 50, reads: 1 }],
          topRead: [{ news: newsItem(1), reads: 2 }],
          accuracy: [{ mode: 'fake', answered: 4, correct: 1 }],
        },
      },
    });
    renderApp('/stats');

    expect(await screen.findByText('897')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Новость 1' })).toBeTruthy();
    expect(screen.getByText('Правда или фейк').closest('tr')!.textContent).toContain('25%');
    expect(screen.getByText('ТАСС').closest('tr')!.textContent).toBe('ТАСС1002');
  });
});
