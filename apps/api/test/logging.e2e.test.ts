import { Logger } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { startTestApp } from './app.js';

describe('request log', () => {
  let ctx: Awaited<ReturnType<typeof startTestApp>>;
  let lines: string[];

  beforeAll(async () => {
    ctx = await startTestApp();
    vi.spyOn(Logger.prototype, 'log').mockImplementation((message: unknown) => {
      lines.push(String(message));
    });
  });
  afterAll(async () => {
    vi.restoreAllMocks();
    await ctx.app.close();
  });

  const logged = async (send: () => Promise<unknown>) => {
    lines = [];
    await send();
    // the line is written once the response has gone out
    await vi.waitFor(() => expect(lines.length).toBeGreaterThan(0));
    return lines.join('\n');
  };

  it('writes method, path, status and duration', async () => {
    const line = await logged(async () => request(ctx.http()).get('/api/v1/news?limit=1'));

    expect(line).toMatch(/^GET \/api\/v1\/news 200 \d+ms$/);
  });

  it('records failures too and never the request body or query', async () => {
    const line = await logged(async () =>
      request(ctx.http())
        .post('/api/v1/auth/login?token=abc')
        .send({ username: 'nobody', password: 'secret-password' }),
    );

    expect(line).toMatch(/POST \/api\/v1\/auth\/login 401 \d+ms/);
    expect(line).not.toContain('secret-password');
    expect(line).not.toContain('token=abc');
  });
});
