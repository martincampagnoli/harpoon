import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from './app/app.module';
import type { Env } from './config/env';

export const GLOBAL_PREFIX = 'api';

/**
 * Builds the Nest app with everything shared by the local server
 * (main.ts) and the Cloud Function (function.ts).
 */
export async function createApp(
  adapter?: ExpressAdapter,
): Promise<INestApplication> {
  const app = adapter
    ? await NestFactory.create(AppModule, adapter)
    : await NestFactory.create(AppModule);

  app.setGlobalPrefix(GLOBAL_PREFIX);
  app.enableShutdownHooks();

  const origins = app
    .get(ConfigService<Env, true>)
    .get('CORS_ORIGINS', { infer: true });
  if (origins.length > 0) {
    app.enableCors({ origin: origins, credentials: false });
  }

  return app;
}
