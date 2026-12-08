import type { JobDraft } from '@harpoon/contracts';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestPrisma, resetDb } from '../../test/test-db';
import type { RawPosting } from '../ingestion/source-adapter';
import { UsersRepository } from '../users/users.repository';
import { dedupeHash } from './dedupe';
import { JobsRepository } from './jobs.repository';

const prisma = createTestPrisma();
const jobs = new JobsRepository(prisma);
const users = new UsersRepository(prisma);

const raw: RawPosting = {
  source: 'MANUAL_TEXT',
  sourceName: 'Pasted text',
  sourceUrl: null,
  externalId: null,
  text: 'posting text',
};

const draft = (over: Partial<JobDraft> = {}): JobDraft => ({
  title: 'Senior Angular Engineer',
  company: 'Kalev Payments',
  location: 'Tallinn',
  countryCode: 'EE',
  workMode: 'REMOTE',
  stack: ['Angular', 'NestJS'],
  salary: { min: 5500, max: 7000, currency: 'EUR', period: 'MONTH' },
  languageReqs: [{ code: 'en', level: 'C1', required: true }],
  seniority: 'SENIOR',
  postedAt: '2026-12-01',
  ...over,
});

async function save(userId: string, d: JobDraft, r: RawPosting = raw) {
  return jobs.create({ userId, raw: r, draft: d, dedupeHash: dedupeHash(d) });
}

async function score(jobId: string, value: number, createdAt: Date) {
  await prisma.fitScore.create({
    data: {
      jobId,
      score: value,
      verdict: value >= 80 ? 'LOCKED' : value >= 60 ? 'CONTACT' : 'NOISE',
      matches: [],
      gaps: [],
      redFlags: [],
      explanation: 'x',
      profileHash: 'p',
      model: 'fake',
      promptVersion: 'v1',
      createdAt,
    },
  });
}

describe('JobsRepository (Postgres)', () => {
  beforeEach(async () => {
    await resetDb(prisma);
    for (const id of ['u1', 'u2']) {
      await users.ensure({
        id,
        email: null,
        name: null,
        isOwner: false,
        isDemo: true,
      });
    }
  });
  afterAll(() => prisma.$disconnect());

  it('stores a parsed posting and returns it in the contract shape', async () => {
    const job = await save('u1', draft());
    expect(job).toMatchObject({
      ...draft(),
      source: 'MANUAL_TEXT',
      status: 'NEW',
      latestScore: null,
      rawText: 'posting text',
    });
    expect(await jobs.get('u1', job.id)).toEqual(job);
  });

  it('keeps users apart', async () => {
    const job = await save('u1', draft());
    expect(await jobs.get('u2', job.id)).toBeNull();
    expect(await jobs.list('u2', { sort: 'createdAt' })).toEqual([]);
    expect(await jobs.delete('u2', job.id)).toBe(false);
    expect(await jobs.update('u2', job.id, { title: 'x' }, 'h')).toBeNull();
  });

  it('finds jobs by dedupe hash and by source URL', async () => {
    const job = await save('u1', draft(), {
      ...raw,
      source: 'MANUAL_URL',
      sourceUrl: 'https://jobs.example/1',
    });
    expect((await jobs.findByDedupeHash('u1', dedupeHash(draft())))?.id).toBe(
      job.id,
    );
    expect(
      (await jobs.findBySourceUrl('u1', 'https://jobs.example/1'))?.id,
    ).toBe(job.id);
    expect(
      await jobs.findBySourceUrl('u2', 'https://jobs.example/1'),
    ).toBeNull();
  });

  it('lists with the latest score, filters and sorts by score', async () => {
    const a = await save('u1', draft({ title: 'A' }));
    const b = await save(
      'u1',
      draft({ title: 'B', countryCode: 'PL', location: 'Warsaw' }),
    );
    await save('u1', draft({ title: 'C (unscored)' }));
    await score(a.id, 90, new Date('2026-12-01'));
    await score(a.id, 55, new Date('2026-12-02')); // latest wins
    await score(b.id, 70, new Date('2026-12-01'));

    const byScore = await jobs.list('u1', { sort: 'score' });
    expect(byScore.map((j) => [j.title, j.latestScore?.score ?? null])).toEqual(
      [
        ['B', 70],
        ['A', 55],
        ['C (unscored)', null],
      ],
    );
    expect(
      (await jobs.list('u1', { sort: 'score', minScore: 60 })).map(
        (j) => j.title,
      ),
    ).toEqual(['B']);
    expect(
      (await jobs.list('u1', { sort: 'createdAt', country: 'PL' })).map(
        (j) => j.title,
      ),
    ).toEqual(['B']);
  });

  it('applies partial edits, including clearing the salary', async () => {
    const job = await save('u1', draft());
    const updated = await jobs.update(
      'u1',
      job.id,
      { countryCode: 'LT', salary: null },
      dedupeHash(draft()),
    );
    expect(updated).toMatchObject({
      countryCode: 'LT',
      salary: null,
      title: draft().title,
    });
  });

  it('enforces one row per posting per user', async () => {
    await save('u1', draft());
    await expect(save('u1', draft())).rejects.toThrow();
    await expect(save('u2', draft())).resolves.toBeTruthy();
  });

  it('deletes', async () => {
    const job = await save('u1', draft());
    expect(await jobs.delete('u1', job.id)).toBe(true);
    expect(await jobs.get('u1', job.id)).toBeNull();
  });
});
