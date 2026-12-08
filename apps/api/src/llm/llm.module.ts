import Anthropic from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { AnthropicProvider } from './anthropic.provider';
import { FakeProvider } from './fake.provider';
import { fakeParseJob } from './fakes/parse-job.fake';
import { LlmRunsRepository } from './llm-runs.repository';
import {
  FAKE_LLM_PROVIDER,
  LLM_CLOCK,
  LlmService,
  REAL_LLM_PROVIDER,
} from './llm.service';

@Module({
  providers: [
    LlmRunsRepository,
    LlmService,
    {
      provide: REAL_LLM_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        if (config.get('LLM_PROVIDER', { infer: true }) !== 'anthropic') {
          return null;
        }
        // Without a key the SDK falls back to an `ant auth login` profile.
        const apiKey = config.get('ANTHROPIC_API_KEY', { infer: true });
        return new AnthropicProvider(
          new Anthropic(apiKey ? { apiKey } : {}),
          config.get('LLM_MODEL', { infer: true }),
        );
      },
    },
    {
      provide: FAKE_LLM_PROVIDER,
      useFactory: () => new FakeProvider({ PARSE_JOB: fakeParseJob }),
    },
    { provide: LLM_CLOCK, useValue: () => performance.now() },
  ],
  exports: [LlmService],
})
export class LlmModule {}
