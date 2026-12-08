import { z } from 'zod';
import {
  CountryCodeSchema,
  CurrencySchema,
  LanguageCodeSchema,
  LanguageLevelSchema,
  SalaryPeriodSchema,
  SenioritySchema,
  WorkModeSchema,
} from './common';
import { FitVerdictSchema } from './fit-score';

export const JobSourceSchema = z.enum(['MANUAL_TEXT', 'MANUAL_URL', 'FEED']);
export type JobSource = z.infer<typeof JobSourceSchema>;

export const LanguageRequirementSchema = z.object({
  code: LanguageCodeSchema,
  level: LanguageLevelSchema,
  /** false = "nice to have" */
  required: z.boolean(),
});
export type LanguageRequirement = z.infer<typeof LanguageRequirementSchema>;

export const SalaryRangeSchema = z
  .object({
    min: z.number().int().positive().nullable(),
    max: z.number().int().positive().nullable(),
    currency: CurrencySchema,
    period: SalaryPeriodSchema,
  })
  .refine((s) => s.min === null || s.max === null || s.max >= s.min, {
    message: 'Salary max must not be below min',
    path: ['max'],
  });
export type SalaryRange = z.infer<typeof SalaryRangeSchema>;

/**
 * What the parser extracts from a posting. Unknown facts are null, never
 * guessed. Also used as the LLM structured-output schema, which is why
 * every field is required-but-nullable rather than optional.
 */
export const JobDraftSchema = z.object({
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().min(1).max(200),
  location: z.string().trim().min(1).max(200),
  countryCode: CountryCodeSchema.nullable(),
  workMode: WorkModeSchema.nullable(),
  stack: z.array(z.string().trim().min(1).max(60)).max(40),
  salary: SalaryRangeSchema.nullable(),
  languageReqs: z.array(LanguageRequirementSchema).max(10),
  seniority: SenioritySchema.nullable(),
  postedAt: z.iso.date().nullable(),
});
export type JobDraft = z.infer<typeof JobDraftSchema>;

export const JOB_TEXT_MIN = 80;
export const JOB_TEXT_MAX = 50_000;

/** Paste a URL or the posting text, exactly one of them. */
export const IngestJobRequestSchema = z.union([
  z.strictObject({
    url: z.url({ protocol: /^https?$/ }),
  }),
  z.strictObject({
    text: z
      .string()
      .trim()
      .min(
        JOB_TEXT_MIN,
        `Paste the full posting (at least ${JOB_TEXT_MIN} characters)`,
      )
      .max(JOB_TEXT_MAX),
  }),
]);
export type IngestJobRequest = z.infer<typeof IngestJobRequestSchema>;

export const JobStatusSchema = z.enum([
  'NEW',
  'APPLIED',
  'CALL',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
]);
export type JobStatus = z.infer<typeof JobStatusSchema>;

export const JobSchema = JobDraftSchema.extend({
  id: z.uuid(),
  source: JobSourceSchema,
  sourceName: z.string(),
  sourceUrl: z.url().nullable(),
  status: JobStatusSchema,
  statusChangedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  latestScore: z
    .object({
      score: z.int().min(0).max(100),
      verdict: FitVerdictSchema,
      at: z.iso.datetime(),
    })
    .nullable(),
});
export type Job = z.infer<typeof JobSchema>;

export const JobSortSchema = z.enum(['score', 'createdAt']);

export const ListJobsQuerySchema = z.object({
  status: JobStatusSchema.optional(),
  country: CountryCodeSchema.optional(),
  minScore: z.coerce.number().int().min(0).max(100).optional(),
  sort: JobSortSchema.default('score'),
});
export type ListJobsQuery = z.infer<typeof ListJobsQuerySchema>;

/** PATCH /jobs/:id: correct whatever the parser got wrong. */
export const UpdateJobRequestSchema = JobDraftSchema.partial().refine(
  (patch) => Object.keys(patch).length > 0,
  { message: 'Nothing to update' },
);
export type UpdateJobRequest = z.infer<typeof UpdateJobRequestSchema>;

export const JobDetailSchema = JobSchema.extend({
  /** The posting as ingested; what the parser and scorer read. */
  rawText: z.string(),
});
export type JobDetail = z.infer<typeof JobDetailSchema>;

export const IngestJobResponseSchema = z.object({
  job: JobDetailSchema,
  /** true when this posting was already saved; nothing new was created. */
  duplicate: z.boolean(),
});
export type IngestJobResponse = z.infer<typeof IngestJobResponseSchema>;
