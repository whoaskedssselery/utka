import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.js';
import { parseEnv, type Env } from '../src/env.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { TEST_DATABASE_URL } from './db.js';

export const testEnv = parseEnv({
  DATABASE_URL: TEST_DATABASE_URL,
  PORT: '0',
  INGEST_INTERVAL_MINUTES: '0',
  JWT_SECRET: 'test-secret-that-is-long-enough-000',
  AUTH_RATE_LIMIT: '1000',
  // tests change the database behind the API's back
  CACHE_SECONDS: '0',
});

/** The real application on the test database, with all tables emptied. */
export async function startTestApp(overrides: Partial<Env> = {}) {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.forRoot({ ...testEnv, ...overrides }),
    { logger: false },
  );
  configureApp(app);
  await app.init();

  const prisma = app.get(PrismaService);
  await prisma.$executeRaw`TRUNCATE users, news, favorites, answers, reads CASCADE`;

  return { app, prisma, http: () => app.getHttpServer() };
}
