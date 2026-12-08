import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AnthropicProvider } from './anthropic.provider';
import { type LlmRequest, LlmOutputError, LlmRefusalError } from './llm.types';

const Answer = z.object({ answer: z.int().min(0).max(10) });

const request: LlmRequest<z.infer<typeof Answer>> = {
  purpose: 'SCORE_FIT',
  system: 'You score things.',
  context: 'Profile: Angular, NestJS',
  input: 'Score this job.',
  schema: Answer,
  effort: 'high',
};

const usage = {
  input_tokens: 120,
  cache_read_input_tokens: 900,
  cache_creation_input_tokens: 0,
  output_tokens: 40,
};

function providerReturning(response: Partial<Anthropic.Beta.BetaMessage>) {
  const create = vi.fn().mockResolvedValue({
    model: 'claude-opus-5-5',
    stop_reason: 'end_turn',
    stop_details: null,
    usage,
    content: [],
    ...response,
  });
  const client = { beta: { messages: { create } } } as unknown as Anthropic;
  return { provider: new AnthropicProvider(client, 'claude-opus-5-5'), create };
}

const text = (t: string) => ({ type: 'text', text: t, citations: null });

describe('AnthropicProvider', () => {
  it('sends a cached system prefix, adaptive thinking, effort, output schema and fallbacks', async () => {
    const { provider, create } = providerReturning({
      content: [text('{"answer":7}')] as Anthropic.Beta.BetaContentBlock[],
    });

    await provider.generate(request);

    const params = create.mock.calls[0][0];
    expect(params).toMatchObject({
      model: 'claude-opus-5-5',
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: { effort: 'high', format: { type: 'json_schema' } },
      messages: [{ role: 'user', content: 'Score this job.' }],
    });
    // The breakpoint goes on the last stable block only.
    expect(params.system).toEqual([
      { type: 'text', text: 'You score things.' },
      {
        type: 'text',
        text: 'Profile: Angular, NestJS',
        cache_control: { type: 'ephemeral' },
      },
    ]);
  });

  it('caches the system block when there is no context, and defaults effort to medium', async () => {
    const { provider, create } = providerReturning({
      content: [text('{"answer":1}')] as Anthropic.Beta.BetaContentBlock[],
    });
    await provider.generate({
      ...request,
      context: undefined,
      effort: undefined,
    });

    const params = create.mock.calls[0][0];
    expect(params.system).toEqual([
      {
        type: 'text',
        text: 'You score things.',
        cache_control: { type: 'ephemeral' },
      },
    ]);
    expect(params.output_config.effort).toBe('medium');
  });

  it('returns the parsed output, the serving model and the usage', async () => {
    const { provider } = providerReturning({
      model: 'claude-opus-4-8', // a fallback answered
      content: [
        text('{"answer":'),
        text('{"answer":7}'),
      ] as Anthropic.Beta.BetaContentBlock[],
    });

    await expect(provider.generate(request)).resolves.toEqual({
      output: { answer: 7 },
      model: 'claude-opus-4-8',
      usage: {
        inputTokens: 120,
        cacheReadTokens: 900,
        cacheWriteTokens: 0,
        outputTokens: 40,
      },
    });
  });

  it('throws LlmRefusalError with the category and the spent usage', async () => {
    const { provider } = providerReturning({
      stop_reason: 'refusal',
      stop_details: {
        type: 'refusal',
        category: 'cyber',
        explanation: null,
      } as Anthropic.Beta.BetaRefusalStopDetails,
    });

    const error = await provider.generate(request).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LlmRefusalError);
    expect(error).toMatchObject({
      category: 'cyber',
      usage: { inputTokens: 120, outputTokens: 40 },
    });
  });

  it('throws LlmOutputError when the output was cut off', async () => {
    const { provider } = providerReturning({
      stop_reason: 'max_tokens',
      content: [text('{"answ')] as Anthropic.Beta.BetaContentBlock[],
    });
    await expect(provider.generate(request)).rejects.toThrow(/max_tokens/);
  });

  it('throws LlmOutputError on invalid JSON', async () => {
    const { provider } = providerReturning({
      content: [text('not json')] as Anthropic.Beta.BetaContentBlock[],
    });
    await expect(provider.generate(request)).rejects.toBeInstanceOf(
      LlmOutputError,
    );
  });

  it('enforces zod rules the JSON schema cannot express', async () => {
    const { provider } = providerReturning({
      content: [text('{"answer":42}')] as Anthropic.Beta.BetaContentBlock[],
    });
    await expect(provider.generate(request)).rejects.toThrow(
      /does not match the SCORE_FIT schema/,
    );
  });

  it('throws LlmOutputError when there is no text block', async () => {
    const { provider } = providerReturning({ content: [] });
    await expect(provider.generate(request)).rejects.toThrow(/no text block/);
  });
});
