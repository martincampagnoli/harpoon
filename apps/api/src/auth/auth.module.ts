import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { UsersModule } from '../users/users.module';
import { FirebaseAuthGuard } from './firebase-auth.guard';
import { FirebaseTokenVerifier, TokenVerifier } from './token-verifier';

@Module({
  imports: [UsersModule],
  providers: [
    { provide: TokenVerifier, useClass: FirebaseTokenVerifier },
    { provide: APP_GUARD, useClass: FirebaseAuthGuard },
  ],
})
export class AuthModule {}
