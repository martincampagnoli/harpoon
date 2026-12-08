import type { Route } from '@angular/router';
import { signedInGuard, signedOutGuard } from './core/auth/auth.guard';

export const appRoutes: Route[] = [
  {
    path: 'sign-in',
    title: 'Sign in · Harpoon',
    canActivate: [signedOutGuard],
    loadComponent: () =>
      import('./core/auth/sign-in.page').then((m) => m.SignInPage),
  },
  {
    path: '',
    canActivate: [signedInGuard],
    loadComponent: () => import('./shell/shell').then((m) => m.Shell),
    children: [
      {
        path: 'profile',
        title: 'Profile · Harpoon',
        loadComponent: () =>
          import('./profile/feature/profile.page').then((m) => m.ProfilePage),
      },
      // Jobs (1.8) becomes the home page; until then, start on the profile.
      { path: '', pathMatch: 'full', redirectTo: 'profile' },
    ],
  },
  { path: '**', redirectTo: '' },
];
