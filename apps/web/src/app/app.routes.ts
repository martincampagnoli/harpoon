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
      {
        path: 'jobs',
        title: 'Jobs · Harpoon',
        loadComponent: () =>
          import('./jobs/feature/jobs.page').then((m) => m.JobsPage),
      },
      {
        path: 'jobs/:id',
        title: 'Job · Harpoon',
        loadComponent: () =>
          import('./jobs/feature/job-detail.page').then((m) => m.JobDetailPage),
      },
      { path: '', pathMatch: 'full', redirectTo: 'jobs' },
    ],
  },
  { path: '**', redirectTo: '' },
];
