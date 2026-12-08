import { describe, expect, it } from 'vitest';
import { achievementIds, MasterCvSchema, type MasterCv } from './master-cv';
import { meetsLanguageLevel } from './common';

const validCv = (): MasterCv => ({
  fullName: 'Alex Demo',
  headline: 'Senior Angular Engineer moving to full stack',
  summary: 'Eight years building large Angular apps.',
  links: [],
  skills: [{ name: 'Angular', level: 'EXPERT', years: 8 }],
  experience: [
    {
      id: 'acme',
      company: 'Acme',
      role: 'Senior Frontend Engineer',
      from: '2021-03',
      to: null,
      achievements: [
        {
          id: 'acme-signals',
          text: 'Migrated a 400-component app to signals and zoneless change detection.',
          skills: ['Angular'],
        },
      ],
    },
  ],
  languages: [{ code: 'en', level: 'C1' }],
  education: [],
});

describe('MasterCvSchema', () => {
  it('accepts a valid CV', () => {
    expect(MasterCvSchema.safeParse(validCv()).success).toBe(true);
  });

  it('rejects an end date before the start date', () => {
    const cv = validCv();
    cv.experience[0].to = '2020-01';
    const result = MasterCvSchema.safeParse(cv);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(['experience', 0, 'to']);
  });

  it('rejects duplicate ids anywhere in the CV', () => {
    const cv = validCv();
    cv.experience[0].achievements.push({
      id: 'acme',
      text: 'Another achievement with a clashing id.',
      skills: [],
    });
    const result = MasterCvSchema.safeParse(cv);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe('Duplicate id "acme"');
  });

  it('rejects month strings that are not YYYY-MM', () => {
    const cv = validCv();
    cv.experience[0].from = '2021-13';
    expect(MasterCvSchema.safeParse(cv).success).toBe(false);
  });

  it('lists achievement ids for citation checks', () => {
    expect(achievementIds(validCv())).toEqual(new Set(['acme-signals']));
  });
});

describe('meetsLanguageLevel', () => {
  it.each([
    ['C1', 'B2', true],
    ['B2', 'B2', true],
    ['B1', 'B2', false],
    ['NATIVE', 'C2', true],
  ] as const)('%s meets %s → %s', (actual, required, expected) => {
    expect(meetsLanguageLevel(actual, required)).toBe(expected);
  });
});
