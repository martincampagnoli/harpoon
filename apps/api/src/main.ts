/** Local development server. Production runs function.ts instead. */
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createApp, GLOBAL_PREFIX } from './bootstrap';
import type { Env } from './config/env';

async function bootstrap() {
  const app = await createApp();
  const port = app.get(ConfigService<Env, true>).get('PORT', { infer: true });
  await app.listen(port);

  // Lets `nx serve` know the server is ready
  if (process.env['NX_READY_SIGNAL_SOCKET']) {
    try {
      const load = new Function('s', 'return import(s)') as (
        s: string,
      ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
      (await load('@nx/js/ready-signal')).emitReadySignal(app.getHttpServer());
    } catch {
      // @nx/js isn't installed
    }
  }
  Logger.log(`API running on http://localhost:${port}/${GLOBAL_PREFIX}`);
}

void bootstrap();
