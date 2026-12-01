import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { ProblemFilter } from './common/problem.filter.js';
import { requestLog } from './common/request-log.js';

/** Everything that applies to the whole application; shared by main.ts and the tests. */
export function configureApp(app: NestExpressApplication): void {
  // first, so that requests rejected by anything below are recorded as well
  app.use(requestLog);
  // publishers' pictures are loaded straight from their servers
  app.use(helmet({ contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'https:'] } } }));
  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new ProblemFilter());
  app.enableShutdownHooks();

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('Утка API').setVersion('1.0').build(),
  );
  SwaggerModule.setup('api/docs', app, cleanupOpenApiDoc(document));
}
