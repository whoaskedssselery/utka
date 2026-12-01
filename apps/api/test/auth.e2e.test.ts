import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from './app.js';

const credentials = { username: 'Roma_1', password: 'correct-horse' };

describe('auth API', () => {
  let ctx: Awaited<ReturnType<typeof startTestApp>>;
  const post = (path: string, body?: object) => request(ctx.http()).post(`/api/v1/auth/${path}`).send(body);

  beforeAll(async () => {
    ctx = await startTestApp();
  });
  afterAll(async () => ctx.app.close());

  it('registers, sets a safe session cookie and hides the password hash', async () => {
    const res = await post('register', credentials);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(String), username: 'roma_1' });
    const cookie = res.headers['set-cookie']![0]!;
    expect(cookie).toMatch(/^session=.+/);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    const stored = await ctx.prisma.user.findUniqueOrThrow({ where: { username: 'roma_1' } });
    expect(stored.passwordHash).not.toContain('correct-horse');
  });

  it('refuses a taken name whatever the letter case', async () => {
    expect((await post('register', { ...credentials, username: 'ROMA_1' })).status).toBe(409);
  });

  it.each([
    { username: 'ab', password: 'long-enough' },
    { username: 'bad name', password: 'long-enough' },
    { username: 'fine', password: 'short' },
    { username: 'fine', password: 'я'.repeat(37) },
    {},
  ])('rejects invalid data %o', async (body) => {
    expect((await post('register', body)).status).toBe(400);
  });

  it('answers wrong password and unknown user the same way', async () => {
    const wrong = await post('login', { ...credentials, password: 'wrong-password' });
    const unknown = await post('login', { username: 'nobody', password: 'wrong-password' });

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('keeps the session until logout', async () => {
    const agent = request.agent(ctx.http());
    await agent.post('/api/v1/auth/login').send(credentials).expect(200);

    expect((await agent.get('/api/v1/auth/me')).body.username).toBe('roma_1');
    await agent.post('/api/v1/auth/logout').expect(204);
    await agent.get('/api/v1/auth/me').expect(401);
  });

  it('rejects a forged cookie', async () => {
    const res = await request(ctx.http()).get('/api/v1/auth/me').set('cookie', 'session=forged.token.value');

    expect(res.status).toBe(401);
  });
});

describe('auth rate limit', () => {
  it('answers 429 after too many attempts', async () => {
    const ctx = await startTestApp({ AUTH_RATE_LIMIT: 2 });
    const attempt = () =>
      request(ctx.http()).post('/api/v1/auth/login').send({ username: 'nobody', password: 'wrong-password' });

    const statuses = [(await attempt()).status, (await attempt()).status, (await attempt()).status];
    await ctx.app.close();

    expect(statuses).toEqual([401, 401, 429]);
  });
});
