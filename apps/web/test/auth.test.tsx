import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { guest, mockApi, renderApp } from './utils';

const fill = async (name: string, password: string) => {
  await userEvent.type(await screen.findByLabelText('Имя пользователя'), name);
  await userEvent.type(screen.getByLabelText('Пароль'), password);
};

describe('sign in page', () => {
  it('checks the fields before calling the server', async () => {
    const calls = mockApi({ ...guest });
    renderApp('/login');

    await fill('ab', '123');
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByText('Не короче 8 символов')).toBeTruthy();
    expect(screen.getByText(/От 3 до 24 символов/)).toBeTruthy();
    expect(calls.filter((c) => c.startsWith('POST'))).toEqual([]);
  });

  it('explains a wrong password', async () => {
    mockApi({ ...guest, 'POST /auth/login': { status: 401 } });
    renderApp('/login');

    await fill('roma', 'long-enough');
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Неверное имя или пароль.');
  });

  it('registers and shows the name in the header', async () => {
    let user: object | null = null;
    mockApi({
      'GET /auth/me': () => (user ? { body: user } : { status: 401 }),
      'POST /auth/register': () => {
        user = { id: '00000000-0000-4000-8000-0000000000aa', username: 'roma' };
        return { status: 201, body: user };
      },
      'GET /news': { body: { items: [], nextCursor: null } },
      'GET /favorites/ids': { body: { ids: [] } },
    });
    renderApp('/login');

    await userEvent.click(await screen.findByRole('button', { name: 'Нет аккаунта? Зарегистрироваться' }));
    await fill('Roma', 'long-enough');
    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    expect(await screen.findByRole('button', { name: 'Выйти' })).toBeTruthy();
    expect(screen.getByText('roma')).toBeTruthy();
  });
});

describe('favorites page', () => {
  it('asks a guest to sign in', async () => {
    mockApi({ ...guest });
    renderApp('/favorites');

    expect(await screen.findByText(/Войдите, чтобы увидеть избранное/)).toBeTruthy();
  });
});
