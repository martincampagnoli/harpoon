import type { JobDetail, JobDraft } from '@harpoon/contracts';
import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../auth/auth-user';
import { UrlFetchError } from '../ingestion/safe-fetch';
import type { RawPosting, SourceAdapter } from '../ingestion/source-adapter';
import { LlmRefusalError } from '../llm/llm.types';
import { dedupeHash } from './dedupe';
import type { JobParser } from './job-parser';
import type { JobsRepository } from './jobs.repository';
import { JobsService } from './jobs.service';

const user: AuthUser = { uid: 'u1', email: null, isOwner: true, isDemo: false };
const text = 'Senior Angular Engineer at Kalev Payments. '.repeat(3);

const draft: JobDraft = {
  title: 'Senior Angular Engineer',
  company: 'Kalev Payments',
  location: 'Tallinn',
  countryCode: 'EE',
  workMode: 'REMOTE',
  stack: ['Angular'],
  salary: null,
  languageReqs: [],
  seniority: 'SENIOR',
  postedAt: null,
};

const url = 'https://jobs.example/1';

const raw: RawPosting = {
  source: 'MANUAL_URL',
  sourceName: 'jobs.example',
  sourceUrl: url,
  externalId: null,
  text,
};

const saved = { id: 'job-1', ...draft } as unknown as JobDetail;

describe('JobsService', () => {
  let adapter: SourceAdapter & { fetch: ReturnType<typeof vi.fn> };
  let parser: { parse: ReturnType<typeof vi.fn> };
  let repo: Record<keyof JobsRepository, ReturnType<typeof vi.fn>>;
  let service: JobsService;

  beforeEach(() => {
    adapter = {
      id: 'test',
      canHandle: () => true,
      fetch: vi.fn().mockResolvedValue(raw),
    };
    parser = { parse: vi.fn().mockResolvedValue(draft) };
    repo = {
      create: vi.fn().mockResolvedValue(saved),
      findByDedupeHash: vi.fn().mockResolvedValue(null),
      findBySourceUrl: vi.fn().mockResolvedValue(null),
      get: vi.fn().mockResolvedValue(saved),
      list: vi.fn(),
      update: vi.fn().mockResolvedValue(saved),
      delete: vi.fn().mockResolvedValue(true),
    };
    service = new JobsService(
      [adapter],
      parser as unknown as JobParser,
      repo as unknown as JobsRepository,
    );
  });

  it('fetches, parses and saves a new posting', async () => {
    const result = await service.ingest(user, { url });

    expect(result).toEqual({ job: saved, duplicate: false });
    expect(parser.parse).toHaveBeenCalledWith(user, text);
    expect(repo.create).toHaveBeenCalledWith({
      userId: 'u1',
      raw,
      draft,
      dedupeHash: dedupeHash(draft),
    });
  });

  it('returns a known link without fetching or parsing again', async () => {
    repo.findBySourceUrl.mockResolvedValue(saved);
    expect(await service.ingest(user, { url })).toEqual({
      job: saved,
      duplicate: true,
    });
    expect(adapter.fetch).not.toHaveBeenCalled();
    expect(parser.parse).not.toHaveBeenCalled();
  });

  it('returns the existing job when the same posting arrives another way', async () => {
    repo.findByDedupeHash.mockResolvedValue(saved);
    expect(await service.ingest(user, { text })).toEqual({
      job: saved,
      duplicate: true,
    });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('skips the LLM when the adapter can normalize by itself', async () => {
    adapter.normalize = () => draft;
    await service.ingest(user, { text });
    expect(parser.parse).not.toHaveBeenCalled();
  });

  it('turns fetch problems into a 422 with the friendly message', async () => {
    adapter.fetch.mockRejectedValue(
      new UrlFetchError('ROBOTS', 'Paste the text instead.'),
    );
    await expect(service.ingest(user, { url })).rejects.toThrow(
      new UnprocessableEntityException('Paste the text instead.'),
    );
  });

  it('turns parser failures into a 422', async () => {
    parser.parse.mockRejectedValue(new LlmRefusalError(null));
    await expect(service.ingest(user, { text })).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('rejects an edit that would duplicate another saved job', async () => {
    repo.findByDedupeHash.mockResolvedValue({ ...saved, id: 'job-2' });
    await expect(
      service.update(user, 'job-1', { location: 'Tartu' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('recomputes the dedupe hash on edit', async () => {
    await service.update(user, 'job-1', { location: 'Tartu' });
    expect(repo.update).toHaveBeenCalledWith(
      'u1',
      'job-1',
      { location: 'Tartu' },
      dedupeHash({ ...draft, location: 'Tartu' }),
    );
  });

  it('answers 404 for jobs that are missing or not yours', async () => {
    repo.get.mockResolvedValue(null);
    repo.delete.mockResolvedValue(false);
    await expect(service.get(user, 'nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.delete(user, 'nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
