import {
  type JobDetail,
  type JobDraft,
  LanguageRequirementSchema,
} from '@harpoon/contracts';
import { z } from 'zod';
import type {
  FitScore,
  Job as JobRow,
  Prisma,
} from '../generated/prisma/client';

export type JobRowWithScore = JobRow & {
  scores: Pick<FitScore, 'score' | 'verdict' | 'createdAt'>[];
};

/** Include the latest score only. */
export const latestScoreInclude = {
  scores: {
    select: { score: true, verdict: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 1,
  },
} satisfies Prisma.JobInclude;

const LanguageReqsSchema = z.array(LanguageRequirementSchema);

export function toJobDetail(row: JobRowWithScore): JobDetail {
  const latest = row.scores[0];
  return {
    id: row.id,
    source: row.source,
    sourceName: row.sourceName,
    sourceUrl: row.sourceUrl,
    title: row.title,
    company: row.company,
    location: row.location,
    countryCode: row.countryCode,
    workMode: row.workMode,
    stack: row.stack,
    salary:
      row.currency && row.salaryPeriod
        ? {
            min: row.salaryMin,
            max: row.salaryMax,
            currency: row.currency as 'PLN',
            period: row.salaryPeriod,
          }
        : null,
    languageReqs: LanguageReqsSchema.parse(row.languageReqs),
    seniority: row.seniority as JobDetail['seniority'],
    postedAt: row.postedAt ? row.postedAt.toISOString().slice(0, 10) : null,
    status: row.status,
    statusChangedAt: row.statusChangedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    latestScore: latest
      ? {
          score: latest.score,
          verdict: latest.verdict,
          at: latest.createdAt.toISOString(),
        }
      : null,
    rawText: row.rawText,
  };
}

/** Draft fields → columns. Partial drafts (PATCH) map only what's present. */
export function draftToColumns(draft: Partial<JobDraft>) {
  const columns: Prisma.JobUpdateManyMutationInput = {};
  if (draft.title !== undefined) columns.title = draft.title;
  if (draft.company !== undefined) columns.company = draft.company;
  if (draft.location !== undefined) columns.location = draft.location;
  if (draft.countryCode !== undefined) columns.countryCode = draft.countryCode;
  if (draft.workMode !== undefined) columns.workMode = draft.workMode;
  if (draft.stack !== undefined) columns.stack = draft.stack;
  if (draft.languageReqs !== undefined)
    columns.languageReqs = draft.languageReqs;
  if (draft.seniority !== undefined) columns.seniority = draft.seniority;
  if (draft.postedAt !== undefined) {
    columns.postedAt = draft.postedAt
      ? new Date(`${draft.postedAt}T00:00:00Z`)
      : null;
  }
  if (draft.salary !== undefined) {
    columns.salaryMin = draft.salary?.min ?? null;
    columns.salaryMax = draft.salary?.max ?? null;
    columns.currency = draft.salary?.currency ?? null;
    columns.salaryPeriod = draft.salary?.period ?? null;
  }
  return columns;
}
