import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestPrisma, resetDb } from '../../test/test-db';
import { UsersRepository } from '../users/users.repository';
import { LlmRunsRepository } from './llm-runs.repository';

const prisma = createTestPrisma();
const runs = new LlmRunsRepository(prisma);
const users = new UsersRepository(prisma);

const run = {
  userId: 'owner-1',
  purpose: 'SCORE_FIT' as const,
  provider: 'anthropic',
  model: 'claude-opus-5-5',
  inputTokens: 120,
  cacheReadTokens: 900,
  cacheWriteTokens: 0,
  outputTokens: 40,
  latencyMs: 1234.6,
  status: 'OK' as const,
};

describe('LlmRunsRepository (Postgres)', () => {
  beforeEach(async () => {
    await resetDb(prisma);
    await users.ensure({
      id: 'owner-1',
      email: 'me@example.com',
      name: null,
      isOwner: true,
      isDemo: false,
    });
  });
  afterAll(() => prisma.$disconnect());

  it('records a run with token counts and rounded latency', async () => {
    const saved = await runs.record(run);
    expect(saved).toMatchObject({ ...run, latencyMs: 1235, error: null });
  });

  it('truncates very long error messages', async () => {
    const saved = await runs.record({
      ...run,
      status: 'ERROR',
      error: 'x'.repeat(5_000),
    });
    expect(saved.error).toHaveLength(2_000);
  });

  it('lists a user’s runs newest first', async () => {
    await prisma.llmRun.create({
      data: {
        ...run,
        latencyMs: 1,
        purpose: 'PARSE_JOB',
        createdAt: new Date('2026-01-01'),
      },
    });
    await runs.record(run);
    const list = await runs.listForUser('owner-1');
    expect(list.map((r) => r.purpose)).toEqual(['SCORE_FIT', 'PARSE_JOB']);
  });
});
