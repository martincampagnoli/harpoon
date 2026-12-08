import type {
  JobDetail,
  JobDraft,
  ListJobsQuery,
  UpdateJobRequest,
} from '@harpoon/contracts';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RawPosting } from '../ingestion/source-adapter';
import { draftToColumns, latestScoreInclude, toJobDetail } from './job.mapper';

export interface CreateJobInput {
  userId: string;
  raw: RawPosting;
  draft: JobDraft;
  dedupeHash: string;
}

@Injectable()
export class JobsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateJobInput): Promise<JobDetail> {
    const { raw, draft } = input;
    const row = await this.prisma.job.create({
      data: {
        userId: input.userId,
        source: raw.source,
        sourceName: raw.sourceName,
        sourceUrl: raw.sourceUrl,
        externalId: raw.externalId,
        rawText: raw.text,
        dedupeHash: input.dedupeHash,
        // create needs the required columns; draftToColumns covers them all
        ...(draftToColumns(draft) as {
          title: string;
          company: string;
          location: string;
        }),
      },
      include: latestScoreInclude,
    });
    return toJobDetail(row);
  }

  async findByDedupeHash(
    userId: string,
    dedupeHash: string,
  ): Promise<JobDetail | null> {
    const row = await this.prisma.job.findUnique({
      where: { userId_dedupeHash: { userId, dedupeHash } },
      include: latestScoreInclude,
    });
    return row ? toJobDetail(row) : null;
  }

  async findBySourceUrl(
    userId: string,
    sourceUrl: string,
  ): Promise<JobDetail | null> {
    const row = await this.prisma.job.findFirst({
      where: { userId, sourceUrl },
      include: latestScoreInclude,
    });
    return row ? toJobDetail(row) : null;
  }

  async get(userId: string, id: string): Promise<JobDetail | null> {
    const row = await this.prisma.job.findFirst({
      where: { id, userId },
      include: latestScoreInclude,
    });
    return row ? toJobDetail(row) : null;
  }

  /**
   * Personal-scale lists (hundreds of jobs): filter by status and country
   * in SQL, then by score and sort in memory, since the score lives on the
   * latest FitScore row.
   */
  async list(userId: string, query: ListJobsQuery): Promise<JobDetail[]> {
    const rows = await this.prisma.job.findMany({
      where: {
        userId,
        ...(query.status && { status: query.status }),
        ...(query.country && { countryCode: query.country }),
      },
      include: latestScoreInclude,
      orderBy: { createdAt: 'desc' },
    });
    const jobs = rows
      .map(toJobDetail)
      .filter(
        (job) =>
          query.minScore === undefined ||
          (job.latestScore?.score ?? -1) >= query.minScore,
      );
    if (query.sort === 'score') {
      // Stable sort keeps newest first among equal (or missing) scores.
      jobs.sort(
        (a, b) => (b.latestScore?.score ?? -1) - (a.latestScore?.score ?? -1),
      );
    }
    return jobs;
  }

  /** null when the job doesn't exist or isn't this user's. */
  async update(
    userId: string,
    id: string,
    patch: UpdateJobRequest,
    dedupeHash: string,
  ): Promise<JobDetail | null> {
    const { count } = await this.prisma.job.updateMany({
      where: { id, userId },
      data: { ...draftToColumns(patch), dedupeHash },
    });
    return count ? this.get(userId, id) : null;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const { count } = await this.prisma.job.deleteMany({
      where: { id, userId },
    });
    return count > 0;
  }
}
