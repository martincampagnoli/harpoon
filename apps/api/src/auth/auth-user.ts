import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';

export interface AuthUser {
  uid: string;
  email: string | null;
  /** Allowlisted in OWNER_EMAILS: gets the real LLM provider. */
  isOwner: boolean;
  /** Everyone who is not an owner runs in demo mode. */
  isDemo: boolean;
}

export interface AuthenticatedRequest {
  user?: AuthUser;
  headers: Record<string, string | string[] | undefined>;
}

export const IS_PUBLIC = 'harpoon:isPublic';

/** Skip authentication for a route or controller (e.g. health checks). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Injects the authenticated user into a handler. */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser => {
    const user = ctx.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user)
      throw new Error('CurrentUser used on a route without authentication');
    return user;
  },
);
