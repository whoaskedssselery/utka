import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('serving the built frontend', () => {
  let app: NestExpressApplication;
  const webRoot = mkdtempSync(join(tmpdir(), 'utka-web-'));

  beforeAll(async () => {
    writeFileSync(join(webRoot, 'index.html'), '<!doctype html><title>spa</title>');
    // NestFactory, as in main.ts: ServeStaticModule does nothing under a testing module
    app = await NestFactory.create<NestExpressApplication>(
      AppModule.forRoot({ DATABASE_URL: 'postgresql://unused', PORT: 0 }, { webRoot }),
      { logger: false },
    );
    vi.spyOn(app.get(PrismaService), 'ping').mockResolvedValue();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    rmSync(webRoot, { recursive: true, force: true });
  });

  it.each(['/', '/favorites'])('serves index.html for %s', async (path) => {
    const res = await request(app.getHttpServer()).get(path);

    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>spa</title>');
  });

  it('keeps unknown API paths as JSON problems', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/nope');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toContain('application/problem+json');
  });

  it('still serves the API', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health');

    expect(res.status).toBe(200);
  });
});
