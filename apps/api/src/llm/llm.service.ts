import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { LlmRunsRepository } from './llm-runs.repository';
import {
  type LlmProvider,
  type LlmRequest,
  type LlmResult,
  LlmError,
  LlmRefusalError,
  ZERO_USAGE,
} from './llm.types';

/** The real provider, or null when LLM_PROVIDER=fake. */
export const REAL_LLM_PROVIDER = Symbol('REAL_LLM_PROVIDER');
export const FAKE_LLM_PROVIDER = Symbol('FAKE_LLM_PROVIDER');
export const LLM_CLOCK = Symbol('LLM_CLOCK');

export type Clock = () => number;

/**
 * The one entry point for model calls. Picks the provider per user (only
 * owners reach the paid model; demo users always get the fake) and logs
 * every call, successful or not, to llm_runs.
 */
@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);

  constructor(
    @Inject(REAL_LLM_PROVIDER) private readonly real: LlmProvider | null,
    @Inject(FAKE_LLM_PROVIDER) private readonly fake: LlmProvider,
    private readonly runs: LlmRunsRepository,
    @Inject(LLM_CLOCK) private readonly now: Clock,
  ) {}

  providerFor(user: AuthUser): LlmProvider {
    return user.isOwner && this.real ? this.real : this.fake;
  }

  async generate<T>(
    user: AuthUser,
    request: LlmRequest<T>,
  ): Promise<LlmResult<T>> {
    const provider = this.providerFor(user);
    const started = this.now();
    const base = {
      userId: user.uid,
      purpose: request.purpose,
      provider: provider.name,
    };

    try {
      const result = await provider.generate(request);
      await this.record({
        ...base,
        ...result.usage,
        model: result.model,
        latencyMs: this.now() - started,
        status: 'OK',
      });
      return result;
    } catch (error) {
      const llmError = error instanceof LlmError ? error : null;
      await this.record({
        ...base,
        ...(llmError?.usage ?? ZERO_USAGE),
        model: llmError?.model ?? provider.model,
        latencyMs: this.now() - started,
        status: error instanceof LlmRefusalError ? 'REFUSED' : 'ERROR',
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /** A failed log write must not cost the user a paid answer. */
  private async record(
    input: Parameters<LlmRunsRepository['record']>[0],
  ): Promise<void> {
    try {
      await this.runs.record(input);
    } catch (error) {
      this.logger.error(`Could not record LLM run: ${String(error)}`);
    }
  }
}
