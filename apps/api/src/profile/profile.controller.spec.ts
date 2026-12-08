import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { sampleProfileInput } from '../../test/fixtures';
import type { AuthUser } from '../auth/auth-user';
import { ProfileController } from './profile.controller';
import type { ProfileRepository } from './profile.repository';

const user: AuthUser = {
  uid: 'u1',
  email: 'me@example.com',
  isOwner: true,
  isDemo: false,
};
const profile = {
  ...sampleProfileInput(),
  updatedAt: '2026-12-08T10:00:00.000Z',
};

function setup(found: typeof profile | null) {
  const repo = {
    find: vi.fn().mockResolvedValue(found),
    save: vi.fn().mockResolvedValue(profile),
  };
  return {
    controller: new ProfileController(repo as unknown as ProfileRepository),
    repo,
  };
}

describe('ProfileController', () => {
  it('returns the signed-in user’s profile', async () => {
    const { controller, repo } = setup(profile);
    await expect(controller.get(user)).resolves.toEqual(profile);
    expect(repo.find).toHaveBeenCalledWith('u1');
  });

  it('answers 404 before the first save', async () => {
    const { controller } = setup(null);
    await expect(controller.get(user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('saves for the signed-in user only', async () => {
    const { controller, repo } = setup(null);
    const input = sampleProfileInput();
    await expect(controller.put(user, input)).resolves.toEqual(profile);
    expect(repo.save).toHaveBeenCalledWith('u1', input);
  });
});
