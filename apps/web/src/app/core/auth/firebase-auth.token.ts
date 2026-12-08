import { InjectionToken } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { type Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import { environment } from '../../../environments/environment';

/** The Firebase Auth instance; tests provide a stub instead. */
export const FIREBASE_AUTH = new InjectionToken<Auth>('FIREBASE_AUTH', {
  providedIn: 'root',
  factory: () => {
    const auth = getAuth(initializeApp(environment.firebase));
    if (environment.authEmulatorUrl) {
      connectAuthEmulator(auth, environment.authEmulatorUrl, {
        disableWarnings: true,
      });
    }
    return auth;
  },
});
