import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';
import type { TestProject } from 'vitest/node';

const workspaceRoot = resolve(import.meta.dirname, '../../..');

declare module 'vitest' {
  export interface ProvidedContext {
    dbSchema: string;
    databaseUrl: string;
  }
}

/**
 * Creates a throwaway Postgres schema, applies all migrations to it and
 * drops it afterwards, so integration tests never touch dev data.
 */
export default async function setup(project: TestProject) {
  config({ path: resolve(workspaceRoot, '.env'), quiet: true });
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is not set. Start the local database with `pnpm db:up`.',
    );
  }

  const schema = `test_${Date.now()}_${process.pid}`;
  const url = new URL(databaseUrl);
  url.searchParams.set('schema', schema);

  execFileSync(
    'pnpm',
    ['prisma', 'migrate', 'deploy', '--config', 'apps/api/prisma.config.ts'],
    {
      cwd: workspaceRoot,
      env: { ...process.env, DATABASE_URL: url.toString() },
      stdio: 'pipe',
    },
  );

  project.provide('dbSchema', schema);
  project.provide('databaseUrl', databaseUrl);

  return async () => {
    const client = new Client({ connectionString: databaseUrl });
    await client.connect();
    await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await client.end();
  };
}
