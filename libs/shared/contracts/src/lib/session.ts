import { z } from 'zod';

/** Who the API thinks you are (GET /api/me). */
export const SessionUserSchema = z.object({
  uid: z.string().min(1),
  email: z.email().nullable(),
  /** Allowlisted in OWNER_EMAILS: gets the real LLM provider. */
  isOwner: z.boolean(),
  /** Everyone who is not an owner runs in demo mode. */
  isDemo: z.boolean(),
});
export type SessionUser = z.infer<typeof SessionUserSchema>;
