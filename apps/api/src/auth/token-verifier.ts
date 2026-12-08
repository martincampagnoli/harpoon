import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { Env } from '../config/env';

/** The parts of a verified ID token the API relies on. */
export interface VerifiedToken {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  /** Firebase anonymous sign-in, used for demo visitors. */
  isAnonymous: boolean;
}

/** Swappable so the guard can be unit-tested without Firebase. */
export abstract class TokenVerifier {
  abstract verify(idToken: string): Promise<VerifiedToken>;
}

@Injectable()
export class FirebaseTokenVerifier extends TokenVerifier {
  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  async verify(idToken: string): Promise<VerifiedToken> {
    // When FIREBASE_AUTH_EMULATOR_HOST is set, the Admin SDK accepts emulator tokens.
    const decoded = await getAuth(this.app()).verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      emailVerified: decoded.email_verified ?? false,
      name: (decoded['name'] as string | undefined) ?? null,
      isAnonymous: decoded.firebase.sign_in_provider === 'anonymous',
    };
  }

  private app() {
    return getApps().length
      ? getApp()
      : initializeApp({
          projectId: this.config.get('FIREBASE_PROJECT_ID', { infer: true }),
        });
  }
}
