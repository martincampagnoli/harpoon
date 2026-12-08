import { describe, expect, it } from 'vitest';
import { validateEnv } from './env';

const base = {
  DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  FIREBASE_PROJECT_ID: 'demo-harpoon',
};

describe('validateEnv', () => {
  it('applies defaults', () => {
    const env = validateEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.LLM_PROVIDER).toBe('fake');
    expect(env.LLM_MODEL).toBe('claude-opus-5-5');
    expect(env.OWNER_EMAILS).toEqual([]);
  });

  it('parses comma-separated owner emails, lower-cased and trimmed', () => {
    const env = validateEnv({
      ...base,
      OWNER_EMAILS: ' Me@Example.com, ,other@x.io ',
    });
    expect(env.OWNER_EMAILS).toEqual(['me@example.com', 'other@x.io']);
  });

  it('falls back to GCLOUD_PROJECT on Cloud Functions', () => {
    const env = validateEnv({
      DATABASE_URL: base.DATABASE_URL,
      GCLOUD_PROJECT: 'harpoon-2027',
    });
    expect(env.FIREBASE_PROJECT_ID).toBe('harpoon-2027');
  });

  it('fails fast with a readable message', () => {
    expect(() =>
      validateEnv({ ...base, DATABASE_URL: 'mysql://nope' }),
    ).toThrow(/DATABASE_URL must be a postgres:\/\/ connection string/);
  });
});
