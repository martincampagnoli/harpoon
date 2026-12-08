import type { Environment } from './environment.model';

/**
 * Production web config for the harpoon-2027 Firebase project. These values
 * are public by design (Firebase web config is not a secret); fill them in
 * from Project settings → Your apps when deploying (Phase 4).
 */
export const environment: Environment = {
  production: true,
  firebase: {
    apiKey: 'TODO-phase-4',
    authDomain: 'harpoon-2027.firebaseapp.com',
    projectId: 'harpoon-2027',
  },
  authEmulatorUrl: null,
};
