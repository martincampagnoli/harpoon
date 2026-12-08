import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Env } from '../config/env';
import { UsersRepository } from '../users/users.repository';
import {
  type AuthenticatedRequest,
  type AuthUser,
  IS_PUBLIC,
} from './auth-user';
import { TokenVerifier, type VerifiedToken } from './token-verifier';

/**
 * Global guard: every route needs a valid Firebase ID token unless marked
 * @Public(). On success the user row is upserted and `request.user` set.
 */
@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  private readonly logger = new Logger(FirebaseAuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: TokenVerifier,
    private readonly users: UsersRepository,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = bearerToken(request.headers['authorization']);
    if (!token) throw new UnauthorizedException('Missing bearer token');

    let verified: VerifiedToken;
    try {
      verified = await this.verifier.verify(token);
    } catch (error) {
      this.logger.debug(`Token rejected: ${(error as Error).message}`);
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = this.toAuthUser(verified);
    await this.users.ensure({
      id: user.uid,
      email: user.email,
      name: verified.name,
      isOwner: user.isOwner,
      isDemo: user.isDemo,
    });
    request.user = user;
    return true;
  }

  private toAuthUser(token: VerifiedToken): AuthUser {
    const owners = this.config.get('OWNER_EMAILS', { infer: true });
    // Only trust a verified email for owner access.
    const isOwner =
      !token.isAnonymous &&
      token.emailVerified &&
      token.email !== null &&
      owners.includes(token.email.toLowerCase());
    return { uid: token.uid, email: token.email, isOwner, isDemo: !isOwner };
  }
}

function bearerToken(header: string | string[] | undefined): string | null {
  if (typeof header !== 'string') return null;
  const [scheme, value] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && value ? value : null;
}
