import { type Mock, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth-user';
import { FakeProvider } from './fake.provider';
import type { LlmRunsRepository } from './llm-runs.repository';
import { LlmService } from './llm.service';
import {
  type LlmProvider,
  type LlmRequest,
  LlmOutputError,
  LlmRefusalError,
} from './llm.types';

const owner: AuthUser = {
  uid: 'owner-1',
  email: 'me@example.com',
  isOwner: true,
  isDemo: false,
};
const demo: AuthUser = {
  uid: 'anon-1',
  email: null,
  isOwner: false,
  isDemo: true,
};

const Answer = z.object({ answer: z.string() });
const request: LlmRequest<z.infer<typeof Answer>> = {
  purpose: 'SCORE_FIT',
  system: 'Score.',
  input: 'job',
  schema: Answer,
};

const usage = {
  inputTokens: 10,
  cacheReadTokens: 500,
  cacheWriteTokens: 0,
  outputTokens: 20,
};

describe('LlmService', () => {
  let real: LlmProvider & { generate: ReturnType<typeof vi.fn> };
  let fake: FakeProvider;
  let runs: { record: ReturnType<typeof vi.fn> };
  let clock: Mock<() => number>;
  let service: LlmService;

  beforeEach(() => {
    real = {
      name: 'anthropic',
      model: 'claude-opus-5-5',
      generate: vi.fn().mockResolvedValue({
        output: { answer: 'real' },
        model: 'claude-opus-5-5',
        usage,
      }),
    };
    fake = new FakeProvider({ SCORE_FIT: () => ({ answer: 'fake' }) });
    runs = { record: vi.fn().mockResolvedValue({}) };
    clock = vi
      .fn<() => number>()
      .mockReturnValueOnce(1_000)
      .mockReturnValueOnce(1_850);
    service = new LlmService(
      real,
      fake,
      runs as unknown as LlmRunsRepository,
      clock,
    );
  });

  it('sends owners to the real provider and logs the run', async () => {
    const result = await service.generate(owner, request);

    expect(result.output).toEqual({ answer: 'real' });
    expect(runs.record).toHaveBeenCalledWith({
      userId: 'owner-1',
      purpose: 'SCORE_FIT',
      provider: 'anthropic',
      model: 'claude-opus-5-5',
      ...usage,
      latencyMs: 850,
      status: 'OK',
    });
  });

  it('never lets demo users reach the real provider', async () => {
    const result = await service.generate(demo, request);

    expect(result.output).toEqual({ answer: 'fake' });
    expect(real.generate).not.toHaveBeenCalled();
    expect(runs.record).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'fake', userId: 'anon-1' }),
    );
  });

  it('uses the fake for owners too when no real provider is configured', async () => {
    service = new LlmService(
      null,
      fake,
      runs as unknown as LlmRunsRepository,
      clock,
    );
    expect(service.providerFor(owner)).toBe(fake);
  });

  it('logs refusals as REFUSED with the tokens spent, then rethrows', async () => {
    real.generate.mockRejectedValue(
      new LlmRefusalError('cyber', usage, 'claude-opus-5-5'),
    );

    await expect(service.generate(owner, request)).rejects.toBeInstanceOf(
      LlmRefusalError,
    );
    expect(runs.record).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'REFUSED',
        inputTokens: 10,
        outputTokens: 20,
        error: 'The model declined the request (cyber)',
      }),
    );
  });

  it('logs other failures as ERROR, with zero usage when none is known', async () => {
    real.generate.mockRejectedValue(new Error('network down'));

    await expect(service.generate(owner, request)).rejects.toThrow(
      'network down',
    );
    expect(runs.record).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'ERROR',
        model: 'claude-opus-5-5',
        inputTokens: 0,
        error: 'network down',
      }),
    );
  });

  it('logs output errors as ERROR', async () => {
    real.generate.mockRejectedValue(new LlmOutputError('bad json', usage));
    await expect(service.generate(owner, request)).rejects.toThrow('bad json');
    expect(runs.record).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'ERROR', outputTokens: 20 }),
    );
  });

  it('still returns the answer when the run log cannot be written', async () => {
    runs.record.mockRejectedValue(new Error('db down'));
    await expect(service.generate(owner, request)).resolves.toMatchObject({
      output: { answer: 'real' },
    });
  });
});
