import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestPrisma, resetDb } from '../../test/test-db';
import { UsersRepository } from './users.repository';

const prisma = createTestPrisma();
const users = new UsersRepository(prisma);

describe('UsersRepository (Postgres)', () => {
  beforeEach(() => resetDb(prisma));
  afterAll(() => prisma.$disconnect());

  const input = {
    id: 'firebase-uid-1',
    email: 'alex@example.com',
    name: 'Alex',
    isOwner: false,
    isDemo: true,
  };

  it('creates the user on first sign-in', async () => {
    const user = await users.ensure(input);
    expect(user).toMatchObject(input);
    expect(user.createdAt).toBeInstanceOf(Date);
  });

  it('updates flags on later sign-ins without duplicating the row', async () => {
    const first = await users.ensure(input);
    const second = await users.ensure({
      ...input,
      isOwner: true,
      isDemo: false,
    });
    expect(second.isOwner).toBe(true);
    expect(second.createdAt).toEqual(first.createdAt);
    expect(await prisma.user.count()).toBe(1);
  });

  it('returns null for an unknown id', async () => {
    expect(await users.findById('nobody')).toBeNull();
  });

  it('deletes a user’s jobs with them (cascade)', async () => {
    await users.ensure(input);
    await prisma.job.create({
      data: {
        userId: input.id,
        source: 'MANUAL_TEXT',
        sourceName: 'manual',
        rawText: 'posting',
        title: 'Senior Angular Engineer',
        company: 'Kalev Payments',
        location: 'Tallinn',
        dedupeHash: 'abc',
      },
    });
    await prisma.user.delete({ where: { id: input.id } });
    expect(await prisma.job.count()).toBe(0);
  });
});
