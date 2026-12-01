import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.js';
import { parseEnv } from './env.js';

// Locally the variables come from the root .env file; on a server they are already set
const envFile = new URL('../../../.env', import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = parseEnv(process.env);
const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(env));
configureApp(app);
await app.listen(env.PORT);
