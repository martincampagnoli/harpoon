export interface Environment {
  production: boolean;
  /** Firebase web config: public by design, not a secret. */
  firebase: { apiKey: string; authDomain: string; projectId: string };
  /** Set to use the local Auth emulator. */
  authEmulatorUrl: string | null;
}
