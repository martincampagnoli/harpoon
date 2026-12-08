import { JobDraftSchema } from '@harpoon/contracts';
import { describe, expect, it } from 'vitest';
import { parsePostingHeuristically } from './parse-job.fake';

describe('parsePostingHeuristically', () => {
  it('pulls a valid draft out of a typical posting', () => {
    const draft = parsePostingHeuristically(
      [
        'Senior Angular Developer at Baltic Ledger',
        'Hybrid, Vilnius office two days a week.',
        'Stack: Angular, RxJS, NgRx, Node.js, PostgreSQL.',
        'Salary: 5 000 - 6 500 EUR gross per month.',
        'Fluent English required. Lithuanian is a plus.',
      ].join('\n'),
    );

    expect(JobDraftSchema.safeParse(draft).success).toBe(true);
    expect(draft).toMatchObject({
      title: 'Senior Angular Developer',
      company: 'Baltic Ledger',
      location: 'Vilnius',
      countryCode: 'LT',
      workMode: 'HYBRID',
      seniority: 'SENIOR',
      salary: { min: 5000, max: 6500, currency: 'EUR', period: 'MONTH' },
    });
    expect(draft.stack).toEqual([
      'Angular',
      'RxJS',
      'NgRx',
      'Node.js',
      'PostgreSQL',
    ]);
    expect(draft.languageReqs).toEqual([
      { code: 'lt', level: 'C1', required: false },
      { code: 'en', level: 'B2', required: true },
    ]);
  });

  it('flags a required local language', () => {
    const draft = parsePostingHeuristically(
      'Frontend Engineer\nCompany: Wisła Soft\nWarsaw. Polish C1 required.',
    );
    expect(draft.company).toBe('Wisła Soft');
    expect(draft.languageReqs).toEqual([
      { code: 'pl', level: 'C1', required: true },
    ]);
  });

  it('falls back to nulls rather than guessing', () => {
    const draft = parsePostingHeuristically('Engineer\nWe build things.');
    expect(draft).toMatchObject({
      company: 'Unknown company',
      countryCode: null,
      workMode: null,
      salary: null,
      seniority: null,
    });
    expect(JobDraftSchema.safeParse(draft).success).toBe(true);
  });
});
