import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Module, type DynamicModule } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ENV, type Env } from './env.js';
import { HealthController } from './health/health.controller.js';
import { PrismaService } from './prisma/prisma.service.js';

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
      imports: serveWeb
        ? [ServeStaticModule.forRoot({ rootPath: webRoot, exclude: ['/api{/*path}'] })]
        : [],
      controllers: [HealthController],
      providers: [{ provide: ENV, useValue: env }, PrismaService],
    };
  }
}
