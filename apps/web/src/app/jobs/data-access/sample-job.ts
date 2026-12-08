import type { JobDetail } from '@harpoon/contracts';

/** A small valid job for tests. */
export function sampleJob(over: Partial<JobDetail> = {}): JobDetail {
  return {
    id: '0b6f1d0e-8a8e-4c0a-9a43-1f0f7f3a2b11',
    source: 'MANUAL_URL',
    sourceName: 'jobs.example',
    sourceUrl: 'https://jobs.example/1',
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
    status: 'NEW',
    statusChangedAt: '2026-12-08T10:00:00.000Z',
    createdAt: '2026-12-08T10:00:00.000Z',
    latestScore: null,
    rawText: 'Senior Angular Engineer at Kalev Payments…',
    ...over,
  };
}
