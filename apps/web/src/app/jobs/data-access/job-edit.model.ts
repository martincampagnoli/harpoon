import {
  type Currency,
  type JobDetail,
  type LanguageLevel,
  type SalaryPeriod,
  type Seniority,
  UpdateJobRequestSchema,
  type WorkMode,
} from '@harpoon/contracts';
import { z } from 'zod';

/**
 * Editable job facts. Mirrors the PATCH body path for path; "unknown" is
 * '' (selects) or null (numbers) so every field has a value to bind to.
 */
export interface JobEditForm {
  title: string;
  company: string;
  location: string;
  countryCode: string;
  workMode: WorkMode | '';
  seniority: Seniority | '';
  stack: string[];
  salary: {
    min: number | null;
    max: number | null;
    currency: Currency;
    period: SalaryPeriod;
  };
  languageReqs: { code: string; level: LanguageLevel; required: boolean }[];
}

export function toJobEditForm(job: JobDetail): JobEditForm {
  return {
    title: job.title,
    company: job.company,
    location: job.location,
    countryCode: job.countryCode ?? '',
    workMode: job.workMode ?? '',
    seniority: job.seniority ?? '',
    stack: [...job.stack],
    salary: job.salary
      ? { ...job.salary }
      : { min: null, max: null, currency: 'PLN', period: 'MONTH' },
    languageReqs: job.languageReqs.map((l) => ({ ...l })),
  };
}

export function toJobPatchInput(form: JobEditForm): unknown {
  const noSalary = form.salary.min === null && form.salary.max === null;
  return {
    ...form,
    countryCode: form.countryCode || null,
    workMode: form.workMode || null,
    seniority: form.seniority || null,
    salary: noSalary ? null : { ...form.salary },
  };
}

/** The API's PATCH contract, applied to the edit form. */
export const JobEditFormSchema = z.preprocess(
  (value) => toJobPatchInput(value as JobEditForm),
  UpdateJobRequestSchema,
);
