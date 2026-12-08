import { z } from 'zod';

const csv = z
  .string()
  .default('')
  .transform((s) =>
    s
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean),
  );

export const EnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  DATABASE_URL: z
    .string()
    .regex(
      /^postgres(ql)?:\/\//,
      'DATABASE_URL must be a postgres:// connection string',
    ),
  /** Postgres schema to use; integration tests run in a throwaway schema. */
  DATABASE_SCHEMA: z.string().optional(),

  LLM_PROVIDER: z.enum(['anthropic', 'fake']).default('fake'),
  LLM_MODEL: z.string().min(1).default('claude-opus-5-5'),
  ANTHROPIC_API_KEY: z.string().optional(),

  /** Falls back to GCLOUD_PROJECT, which Cloud Functions sets. */
  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_AUTH_EMULATOR_HOST: z.string().optional(),

  /** Emails allowed to use the real LLM provider; everyone else is demo. */
  OWNER_EMAILS: csv.transform((list) => list.map((e) => e.toLowerCase())),
  CORS_ORIGINS: csv,
});

export type Env = z.infer<typeof EnvSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = EnvSchema.safeParse({
    ...raw,
    FIREBASE_PROJECT_ID: raw['FIREBASE_PROJECT_ID'] ?? raw['GCLOUD_PROJECT'],
  });
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
