import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  IngestJobRequestSchema,
  JobDraftSchema,
  ListJobsQuerySchema,
  UpdateJobRequestSchema,
} from './job';
import { PreferencesSchema } from './preferences';

const posting = 'Senior Angular Engineer at Kalev Payments. '.repeat(3);

describe('IngestJobRequestSchema', () => {
  it('accepts a URL', () => {
    expect(
      IngestJobRequestSchema.safeParse({ url: 'https://example.com/job/1' })
        .success,
    ).toBe(true);
  });

  it('accepts pasted text', () => {
    expect(IngestJobRequestSchema.safeParse({ text: posting }).success).toBe(
      true,
    );
  });

  it('rejects both at once', () => {
    expect(
      IngestJobRequestSchema.safeParse({
        url: 'https://example.com',
        text: posting,
      }).success,
    ).toBe(false);
  });

  it('rejects neither', () => {
    expect(IngestJobRequestSchema.safeParse({}).success).toBe(false);
  });

  it('rejects non-http URLs', () => {
    expect(
      IngestJobRequestSchema.safeParse({ url: 'file:///etc/passwd' }).success,
    ).toBe(false);
  });

  it('rejects text too short to be a posting', () => {
    expect(
      IngestJobRequestSchema.safeParse({ text: 'Angular dev' }).success,
    ).toBe(false);
  });
});

describe('JobDraftSchema', () => {
  const draft = {
    title: 'Senior Angular Engineer',
    company: 'Kalev Payments',
    location: 'Tallinn',
    countryCode: 'EE',
    workMode: 'REMOTE',
    stack: ['Angular', 'NestJS'],
    salary: { min: 5500, max: 7000, currency: 'EUR', period: 'MONTH' },
    languageReqs: [{ code: 'en', level: 'C1', required: true }],
    seniority: 'SENIOR',
    postedAt: null,
  };

  it('accepts a parsed posting with unknowns as null', () => {
    expect(
      JobDraftSchema.safeParse({ ...draft, salary: null, workMode: null })
        .success,
    ).toBe(true);
  });

  it('rejects a salary range where max < min', () => {
    const result = JobDraftSchema.safeParse({
      ...draft,
      salary: { ...draft.salary, min: 9000, max: 5000 },
    });
    expect(result.success).toBe(false);
  });

  it('converts to a JSON schema with every field required (LLM structured output)', () => {
    const json = z.toJSONSchema(JobDraftSchema) as { required: string[] };
    expect(json.required).toEqual(Object.keys(draft));
  });
});

describe('UpdateJobRequestSchema', () => {
  it('accepts a single corrected field', () => {
    expect(
      UpdateJobRequestSchema.safeParse({ countryCode: 'PL' }).success,
    ).toBe(true);
  });

  it('still enforces field rules', () => {
    expect(
      UpdateJobRequestSchema.safeParse({ countryCode: 'Poland' }).success,
    ).toBe(false);
  });

  it('rejects an empty patch', () => {
    expect(UpdateJobRequestSchema.safeParse({}).success).toBe(false);
  });
});

describe('ListJobsQuerySchema', () => {
  it('coerces query-string numbers and defaults the sort', () => {
    expect(ListJobsQuerySchema.parse({ minScore: '60' })).toEqual({
      minScore: 60,
      sort: 'score',
    });
  });
});

describe('PreferencesSchema', () => {
  it('requires at least one country', () => {
    const result = PreferencesSchema.safeParse({
      countries: [],
      workModes: ['REMOTE'],
      seniority: ['SENIOR'],
      euCitizen: true,
      needsVisaSponsorship: false,
    });
    expect(result.success).toBe(false);
  });
});
