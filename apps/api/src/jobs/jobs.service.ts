import type {
  IngestJobRequest,
  IngestJobResponse,
  JobDetail,
  UpdateJobRequest,
} from '@harpoon/contracts';
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { UrlFetchError } from '../ingestion/safe-fetch';
import {
  SOURCE_ADAPTERS,
  type SourceAdapter,
} from '../ingestion/source-adapter';
import { LlmError } from '../llm/llm.types';
import { dedupeHash } from './dedupe';
import { JobParser } from './job-parser';
import { JobsRepository } from './jobs.repository';

@Injectable()
export class JobsService {
  constructor(
    @Inject(SOURCE_ADAPTERS) private readonly adapters: SourceAdapter[],
    private readonly parser: JobParser,
    private readonly jobs: JobsRepository,
  ) {}

  /**
   * adapter → (known URL? stop) → parse → (known posting? stop) → save.
   * Duplicates return the existing job instead of an error, so pasting the
   * same thing twice is harmless and the second paste costs no LLM call
   * when it is the same link.
   */
  async ingest(
    user: AuthUser,
    request: IngestJobRequest,
  ): Promise<IngestJobResponse> {
    const adapter = this.adapters.find((a) => a.canHandle(request));
    if (!adapter) throw new UnprocessableEntityException('Unsupported source');

    if ('url' in request) {
      const known = await this.jobs.findBySourceUrl(user.uid, request.url);
      if (known) return { job: known, duplicate: true };
    }

    const raw = await adapter.fetch(request).catch((error: unknown) => {
      if (error instanceof UrlFetchError) {
        throw new UnprocessableEntityException(error.message);
      }
      throw error;
    });

    if (raw.sourceUrl) {
      const known = await this.jobs.findBySourceUrl(user.uid, raw.sourceUrl);
      if (known) return { job: known, duplicate: true };
    }

    const draft =
      adapter.normalize?.(raw) ??
      (await this.parser.parse(user, raw.text).catch((error: unknown) => {
        if (error instanceof LlmError) {
          throw new UnprocessableEntityException(
            'Could not read this posting. Check it is a single job ad and try again.',
          );
        }
        throw error;
      }));

    const hash = dedupeHash(draft);
    const known = await this.jobs.findByDedupeHash(user.uid, hash);
    if (known) return { job: known, duplicate: true };

    const job = await this.jobs.create({
      userId: user.uid,
      raw,
      draft,
      dedupeHash: hash,
    });
    return { job, duplicate: false };
  }

  async get(user: AuthUser, id: string): Promise<JobDetail> {
    const job = await this.jobs.get(user.uid, id);
    if (!job) throw new NotFoundException('Job not found');
    return job;
  }

  async update(
    user: AuthUser,
    id: string,
    patch: UpdateJobRequest,
  ): Promise<JobDetail> {
    const current = await this.get(user, id);
    const hash = dedupeHash({ ...current, ...patch });
    const clash = await this.jobs.findByDedupeHash(user.uid, hash);
    if (clash && clash.id !== id) {
      throw new ConflictException(
        'Another saved job already has this title, company and location',
      );
    }
    const updated = await this.jobs.update(user.uid, id, patch, hash);
    if (!updated) throw new NotFoundException('Job not found');
    return updated;
  }

  async delete(user: AuthUser, id: string): Promise<void> {
    if (!(await this.jobs.delete(user.uid, id))) {
      throw new NotFoundException('Job not found');
    }
  }
}
