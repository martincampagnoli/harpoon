import { z } from 'zod';

export const FitVerdictSchema = z.enum(['LOCKED', 'CONTACT', 'NOISE']);
export type FitVerdict = z.infer<typeof FitVerdictSchema>;

export const LOCKED_MIN = 80;
export const CONTACT_MIN = 60;

/** Locked ≥ 80, Contact 60–79, Noise < 60. */
export function verdictForScore(score: number): FitVerdict {
  if (score >= LOCKED_MIN) return 'LOCKED';
  if (score >= CONTACT_MIN) return 'CONTACT';
  return 'NOISE';
}

export const FitItemSchema = z.object({
  label: z.string().trim().min(1).max(120),
  detail: z.string().trim().max(400).nullable(),
});
export type FitItem = z.infer<typeof FitItemSchema>;

export const RedFlagCodeSchema = z.enum([
  'LANGUAGE',
  'LOCATION',
  'WORK_MODE',
  'VISA',
  'SALARY',
  'SENIORITY',
  'DEAL_BREAKER',
  'OTHER',
]);

export const RedFlagSchema = z.object({
  code: RedFlagCodeSchema,
  /** blocker = you cannot realistically take this job as posted */
  severity: z.enum(['BLOCKER', 'WARNING']),
  message: z.string().trim().min(1).max(300),
});
export type RedFlag = z.infer<typeof RedFlagSchema>;

/** Exactly what the LLM must return (structured output). */
export const LlmFitAssessmentSchema = z.object({
  score: z.int().min(0).max(100),
  matches: z.array(FitItemSchema).max(15),
  gaps: z.array(FitItemSchema).max(15),
  redFlags: z.array(RedFlagSchema).max(10),
  explanation: z.string().trim().min(1).max(1500),
});
export type LlmFitAssessment = z.infer<typeof LlmFitAssessmentSchema>;

export const FitScoreSchema = LlmFitAssessmentSchema.extend({
  id: z.uuid(),
  jobId: z.uuid(),
  verdict: FitVerdictSchema,
  model: z.string(),
  promptVersion: z.string(),
  createdAt: z.iso.datetime(),
});
export type FitScore = z.infer<typeof FitScoreSchema>;
