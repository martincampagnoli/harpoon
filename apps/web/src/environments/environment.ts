import type { Environment } from './environment.model';

/** Local development: Firebase Auth emulator with a demo- project (no real resources). */
export const environment: Environment = {
  production: false,
  firebase: {
    apiKey: 'demo-api-key',
    authDomain: 'demo-harpoon.firebaseapp.com',
    projectId: 'demo-harpoon',
  },
  authEmulatorUrl: 'http://127.0.0.1:9099',
};
