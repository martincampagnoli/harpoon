import { ConfigService } from '@nestjs/config';
import { inject } from 'vitest';
import { type Env, validateEnv } from '../src/config/env';
import { PrismaService } from '../src/prisma/prisma.service';

/** A PrismaService bound to this run's throwaway schema. */
export function createTestPrisma(): PrismaService {
  const env = validateEnv({
    DATABASE_URL: inject('databaseUrl'),
    DATABASE_SCHEMA: inject('dbSchema'),
    FIREBASE_PROJECT_ID: 'demo-harpoon',
  });
  return new PrismaService(new ConfigService<Env, true>(env));
}

/** Empties every table; call in beforeEach for isolated tests. */
export async function resetDb(prisma: PrismaService): Promise<void> {
  // users cascades to profiles, jobs, scores, events and llm runs
  await prisma.user.deleteMany();
}
