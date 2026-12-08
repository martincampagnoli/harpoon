import { Injectable } from '@nestjs/common';
import type { LlmRun, LlmRunStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { LlmPurpose, LlmUsage } from './llm.types';

export interface RecordLlmRunInput extends LlmUsage {
  userId: string;
  purpose: LlmPurpose;
  provider: string;
  model: string;
  latencyMs: number;
  status: LlmRunStatus;
  error?: string;
}

const MAX_ERROR_LENGTH = 2_000;

@Injectable()
export class LlmRunsRepository {
  constructor(private readonly prisma: PrismaService) {}

  record(input: RecordLlmRunInput): Promise<LlmRun> {
    return this.prisma.llmRun.create({
      data: {
        ...input,
        latencyMs: Math.round(input.latencyMs),
        error: input.error?.slice(0, MAX_ERROR_LENGTH),
      },
    });
  }

  listForUser(userId: string, limit = 50): Promise<LlmRun[]> {
    return this.prisma.llmRun.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
