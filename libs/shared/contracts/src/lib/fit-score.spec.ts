import { describe, expect, it } from 'vitest';
import { LlmFitAssessmentSchema, verdictForScore } from './fit-score';
import { canTransition, JOB_STATUS_TRANSITIONS } from './pipeline';

describe('verdictForScore', () => {
  it.each([
    [100, 'LOCKED'],
    [80, 'LOCKED'],
    [79, 'CONTACT'],
    [60, 'CONTACT'],
    [59, 'NOISE'],
    [0, 'NOISE'],
  ] as const)('%i → %s', (score, verdict) => {
    expect(verdictForScore(score)).toBe(verdict);
  });
});

describe('LlmFitAssessmentSchema', () => {
  const assessment = {
    score: 87,
    matches: [{ label: 'Angular signals', detail: null }],
    gaps: [],
    redFlags: [
      { code: 'LANGUAGE', severity: 'BLOCKER', message: 'Requires Polish C1' },
    ],
    explanation: 'Strong frontend fit.',
  };

  it('accepts a well-formed assessment', () => {
    expect(LlmFitAssessmentSchema.safeParse(assessment).success).toBe(true);
  });

  it('rejects out-of-range or fractional scores', () => {
    expect(
      LlmFitAssessmentSchema.safeParse({ ...assessment, score: 101 }).success,
    ).toBe(false);
    expect(
      LlmFitAssessmentSchema.safeParse({ ...assessment, score: 72.5 }).success,
    ).toBe(false);
  });
});

describe('pipeline transitions', () => {
  it('allows the happy path', () => {
    expect(canTransition('NEW', 'APPLIED')).toBe(true);
    expect(canTransition('APPLIED', 'CALL')).toBe(true);
    expect(canTransition('INTERVIEW', 'OFFER')).toBe(true);
  });

  it('allows rejection from every active stage', () => {
    for (const from of [
      'NEW',
      'APPLIED',
      'CALL',
      'INTERVIEW',
      'OFFER',
    ] as const) {
      expect(canTransition(from, 'REJECTED')).toBe(true);
    }
  });

  it('blocks skipping stages', () => {
    expect(canTransition('NEW', 'OFFER')).toBe(false);
    expect(canTransition('APPLIED', 'INTERVIEW')).toBe(false);
  });

  it('never lists a status as a transition to itself', () => {
    for (const [from, targets] of Object.entries(JOB_STATUS_TRANSITIONS)) {
      expect(targets).not.toContain(from);
    }
  });
});
