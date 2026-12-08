import { defineConfig } from 'vitest/config';

/** Integration tests: real Postgres (`pnpm db:up`), one throwaway schema per run. */
export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/api-int',
  resolve: { tsconfigPaths: true },
  test: {
    name: 'api-int',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['src/**/*.int-spec.ts'],
    globalSetup: ['./test/db-global-setup.ts'],
    fileParallelism: false,
    reporters: ['default'],
  },
}));
