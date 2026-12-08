import type { z } from 'zod';
import type { LlmPurpose } from '../generated/prisma/client';

export type { LlmPurpose };

export type LlmEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

export interface LlmRequest<T> {
  purpose: LlmPurpose;
  /** Stable instructions. Never put per-request data here: it breaks the prompt cache. */
  system: string;
  /**
   * Stable per-user context (e.g. the profile block). Sent after `system`
   * and marked for prompt caching, so repeated calls reuse it.
   */
  context?: string;
  /** The per-request part: the job posting, the question, etc. */
  input: string;
  /** The output must match this schema; it doubles as the JSON schema sent to the model. */
  schema: z.ZodType<T>;
  effort?: LlmEffort;
  maxTokens?: number;
}

export interface LlmUsage {
  inputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  outputTokens: number;
}

export interface LlmResult<T> {
  output: T;
  /** The model that actually answered (a server-side fallback can change it). */
  model: string;
  usage: LlmUsage;
}

/** Anything that can turn an LlmRequest into a schema-valid result. */
export interface LlmProvider {
  readonly name: string;
  readonly model: string;
  generate<T>(request: LlmRequest<T>): Promise<LlmResult<T>>;
}

export const ZERO_USAGE: LlmUsage = {
  inputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
};

/** Base class so callers can tell LLM failures from other errors. */
export class LlmError extends Error {
  constructor(
    message: string,
    /** Tokens spent before the failure, so the run log stays accurate. */
    readonly usage: LlmUsage = ZERO_USAGE,
    readonly model?: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** The model (and every fallback) declined the request. */
export class LlmRefusalError extends LlmError {
  constructor(
    readonly category: string | null,
    usage?: LlmUsage,
    model?: string,
  ) {
    super(
      `The model declined the request${category ? ` (${category})` : ''}`,
      usage,
      model,
    );
  }
}

/** The model answered, but not with output we can use (truncated or off-schema). */
export class LlmOutputError extends LlmError {}
