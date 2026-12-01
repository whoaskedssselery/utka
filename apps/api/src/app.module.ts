import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Module, type DynamicModule } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ZodValidationPipe } from 'nestjs-zod';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CoreModule } from './core.module.js';
import type { Env } from './env.js';
import { HealthController } from './health/health.controller.js';
import { FavoritesModule } from './favorites/favorites.module.js';
import { GameModule } from './game/game.module.js';
import { NewsModule } from './news/news.module.js';

interface AppModuleOptions {
  /** Folder with the built frontend; skipped when it has no index.html (API-only development) */
  webRoot?: string;
}

@Module({})
export class AppModule {
  static forRoot(env: Env, { webRoot }: AppModuleOptions = {}): DynamicModule {
    const serveWeb = webRoot !== undefined && existsSync(join(webRoot, 'index.html'));

    return {
      module: AppModule,
      imports: [
        CoreModule.forRoot(env),
        AuthModule,
        NewsModule,
        FavoritesModule,
        GameModule,
        AnalyticsModule,
        ...(serveWeb ? [ServeStaticModule.forRoot({ rootPath: webRoot!, exclude: ['/api{/*path}'] })] : []),
      ],
      controllers: [HealthController],
      providers: [{ provide: APP_PIPE, useClass: ZodValidationPipe }],
    };
  }
}
