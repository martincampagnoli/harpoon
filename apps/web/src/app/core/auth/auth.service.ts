import { httpResource } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import type { SessionUser } from '@harpoon/contracts';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { FIREBASE_AUTH } from './firebase-auth.token';

/**
 * Firebase sign-in state as signals. Google sign-in is for the owner (an
 * allowlisted email unlocks the real LLM); "Try the demo" signs in
 * anonymously. Which of the two you are is decided by the API (/api/me).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = inject(FIREBASE_AUTH);

  /** undefined until Firebase has restored the session. */
  private readonly firebaseUser = signal<User | null | undefined>(undefined);

  readonly ready = computed(() => this.firebaseUser() !== undefined);
  readonly signedIn = computed(() => !!this.firebaseUser());

  /**
   * The API's view of the user: owner or demo. Typed but not zod-parsed:
   * it only drives a badge, and keeping zod out of the initial bundle
   * matters more here.
   */
  readonly session = httpResource<SessionUser>(() =>
    this.signedIn() ? '/api/me' : undefined,
  );

  readonly displayName = computed(() => {
    const user = this.firebaseUser();
    if (!user) return null;
    return user.isAnonymous ? 'Demo visitor' : (user.displayName ?? user.email);
  });

  constructor() {
    onAuthStateChanged(this.auth, (user) => this.firebaseUser.set(user));
  }

  /** Resolves once the persisted session (if any) has been restored. */
  async isSignedIn(): Promise<boolean> {
    await this.auth.authStateReady();
    return this.auth.currentUser !== null;
  }

  /** A fresh ID token for API calls; Firebase refreshes it when needed. */
  async idToken(): Promise<string | null> {
    await this.auth.authStateReady();
    return (await this.auth.currentUser?.getIdToken()) ?? null;
  }

  async signInWithGoogle(): Promise<void> {
    await signInWithPopup(this.auth, new GoogleAuthProvider());
  }

  async signInAsDemo(): Promise<void> {
    await signInAnonymously(this.auth);
  }

  async signOut(): Promise<void> {
    await signOut(this.auth);
  }
}
