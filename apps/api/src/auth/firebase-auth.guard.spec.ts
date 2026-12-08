import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Env, validateEnv } from '../config/env';
import type { UsersRepository } from '../users/users.repository';
import type { AuthenticatedRequest } from './auth-user';
import { FirebaseAuthGuard } from './firebase-auth.guard';
import type { TokenVerifier, VerifiedToken } from './token-verifier';

const owner: VerifiedToken = {
  uid: 'owner-1',
  email: 'Owner@Example.com',
  emailVerified: true,
  name: 'Owner',
  isAnonymous: false,
};

function setup(
  opts: { isPublic?: boolean; token?: VerifiedToken | Error } = {},
) {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue(opts.isPublic ?? false),
  };
  const verifier = {
    verify: vi.fn(async () => {
      if (opts.token instanceof Error) throw opts.token;
      return opts.token ?? owner;
    }),
  };
  const users = { ensure: vi.fn().mockResolvedValue({}) };
  const config = new ConfigService<Env, true>(
    validateEnv({
      DATABASE_URL: 'postgres://u:p@localhost/db',
      FIREBASE_PROJECT_ID: 'demo-harpoon',
      OWNER_EMAILS: 'owner@example.com',
    }),
  );
  const guard = new FirebaseAuthGuard(
    reflector as unknown as Reflector,
    verifier as unknown as TokenVerifier,
    users as unknown as UsersRepository,
    config,
  );
  return { guard, verifier, users };
}

function context(authorization?: string) {
  const request: AuthenticatedRequest = { headers: { authorization } };
  const ctx = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { ctx, request };
}

describe('FirebaseAuthGuard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lets @Public() routes through without a token', async () => {
    const { guard, verifier } = setup({ isPublic: true });
    await expect(guard.canActivate(context().ctx)).resolves.toBe(true);
    expect(verifier.verify).not.toHaveBeenCalled();
  });

  it('rejects a request with no bearer token', async () => {
    const { guard } = setup();
    await expect(guard.canActivate(context().ctx)).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(guard.canActivate(context('Basic abc').ctx)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a token the verifier refuses', async () => {
    const { guard, users } = setup({ token: new Error('expired') });
    await expect(guard.canActivate(context('Bearer bad').ctx)).rejects.toThrow(
      'Invalid or expired token',
    );
    expect(users.ensure).not.toHaveBeenCalled();
  });

  it('marks an allowlisted, verified email as owner and upserts the user', async () => {
    const { guard, users } = setup();
    const { ctx, request } = context('Bearer good');
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(request.user).toEqual({
      uid: 'owner-1',
      email: 'Owner@Example.com',
      isOwner: true,
      isDemo: false,
    });
    expect(users.ensure).toHaveBeenCalledWith({
      id: 'owner-1',
      email: 'Owner@Example.com',
      name: 'Owner',
      isOwner: true,
      isDemo: false,
    });
  });

  it('does not trust an unverified email for owner access', async () => {
    const { guard } = setup({ token: { ...owner, emailVerified: false } });
    const { ctx, request } = context('Bearer good');
    await guard.canActivate(ctx);
    expect(request.user?.isOwner).toBe(false);
    expect(request.user?.isDemo).toBe(true);
  });

  it('treats anonymous visitors as demo users', async () => {
    const { guard } = setup({
      token: {
        uid: 'anon-1',
        email: null,
        emailVerified: false,
        name: null,
        isAnonymous: true,
      },
    });
    const { ctx, request } = context('Bearer anon');
    await guard.canActivate(ctx);
    expect(request.user).toEqual({
      uid: 'anon-1',
      email: null,
      isOwner: false,
      isDemo: true,
    });
  });
});
