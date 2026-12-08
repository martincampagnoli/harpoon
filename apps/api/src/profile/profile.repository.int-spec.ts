import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { sampleProfileInput } from '../../test/fixtures';
import { createTestPrisma, resetDb } from '../../test/test-db';
import { UsersRepository } from '../users/users.repository';
import { CorruptProfileError, ProfileRepository } from './profile.repository';

const prisma = createTestPrisma();
const profiles = new ProfileRepository(prisma);
const users = new UsersRepository(prisma);
const userId = 'owner-1';

describe('ProfileRepository (Postgres)', () => {
  beforeEach(async () => {
    await resetDb(prisma);
    await users.ensure({
      id: userId,
      email: 'me@example.com',
      name: null,
      isOwner: true,
      isDemo: false,
    });
  });
  afterAll(() => prisma.$disconnect());

  it('returns null before the first save', async () => {
    expect(await profiles.find(userId)).toBeNull();
  });

  it('saves and reads back the same profile', async () => {
    const input = sampleProfileInput();
    const saved = await profiles.save(userId, input);

    expect(saved).toMatchObject(input);
    expect(saved.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(await profiles.find(userId)).toEqual(saved);
  });

  it('replaces the profile on later saves', async () => {
    await profiles.save(userId, sampleProfileInput());
    const input = sampleProfileInput();
    input.masterCv.headline = 'Full-stack engineer (Angular + NestJS)';
    input.preferences.countries = ['EE'];

    const saved = await profiles.save(userId, input);

    expect(saved.masterCv.headline).toBe(
      'Full-stack engineer (Angular + NestJS)',
    );
    expect(saved.preferences.countries).toEqual(['EE']);
    expect(await prisma.profile.count()).toBe(1);
  });

  it('refuses to return a stored profile that breaks the contract', async () => {
    await prisma.profile.create({
      data: {
        userId,
        masterCv: { fullName: '' },
        preferences: sampleProfileInput().preferences,
      },
    });
    await expect(profiles.find(userId)).rejects.toBeInstanceOf(
      CorruptProfileError,
    );
  });
});
