import { Controller, Get } from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../auth/auth-user';

@Controller('me')
export class MeController {
  /** Lets the web app know whether it is in owner or demo mode. */
  @Get()
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}
