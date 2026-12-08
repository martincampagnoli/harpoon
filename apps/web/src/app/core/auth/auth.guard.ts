import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// inject() only works before the first await, so resolve deps up front.

/** Signed-in users only; everyone else goes to the sign-in page. */
export const signedInGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return (await auth.isSignedIn()) || router.createUrlTree(['/sign-in']);
};

/** The sign-in page is pointless once signed in. */
export const signedOutGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return !(await auth.isSignedIn()) || router.createUrlTree(['/']);
};
