import { Global, Module, type DynamicModule } from '@nestjs/common';
import { ENV, type Env } from './env.js';
import { PrismaService } from './prisma/prisma.service.js';

/** Configuration and database, available to every module. */
@Global()
@Module({})
export class CoreModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: CoreModule,
      providers: [{ provide: ENV, useValue: env }, PrismaService],
      exports: [ENV, PrismaService],
    };
  }
}
