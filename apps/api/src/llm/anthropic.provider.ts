import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import {
  type LlmProvider,
  type LlmRequest,
  type LlmResult,
  type LlmUsage,
  LlmOutputError,
  LlmRefusalError,
} from './llm.types';

const FALLBACK_BETA = 'server-side-fallback-2026-07-01';
const DEFAULT_MAX_TOKENS = 16_000;

/**
 * Claude via the official SDK: structured output, adaptive thinking (always
 * on for Opus 5.5), explicit effort, prompt caching of the stable prefix and
 * server-side fallbacks when the model declines for policy reasons.
 */
export class AnthropicProvider implements LlmProvider {
  readonly name = 'anthropic';

  constructor(
    private readonly client: Anthropic,
    readonly model: string,
  ) {}

  async generate<T>(request: LlmRequest<T>): Promise<LlmResult<T>> {
    // Stable blocks first; the cache breakpoint sits on the last stable one.
    const system: Anthropic.Beta.BetaTextBlockParam[] = [
      { type: 'text', text: request.system },
    ];
    if (request.context) {
      system.push({ type: 'text', text: request.context });
    }
    system[system.length - 1].cache_control = { type: 'ephemeral' };

    // create() rather than parse(): parse() throws on a refusal before we
    // can read stop_reason, and we validate with our own schema anyway.
    const response = await this.client.beta.messages.create({
      model: this.model,
      max_tokens: request.maxTokens ?? DEFAULT_MAX_TOKENS,
      betas: [FALLBACK_BETA],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: {
        effort: request.effort ?? 'medium',
        format: zodOutputFormat(request.schema),
      },
      system,
      messages: [{ role: 'user', content: request.input }],
    });

    const usage = toUsage(response.usage);
    const model = response.model;

    if (response.stop_reason === 'refusal') {
      throw new LlmRefusalError(
        response.stop_details?.category ?? null,
        usage,
        model,
      );
    }
    if (response.stop_reason === 'max_tokens') {
      throw new LlmOutputError(
        'The response hit max_tokens before the output was complete',
        usage,
        model,
      );
    }

    // With a fallback, earlier blocks may belong to the model that declined.
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .at(-1)?.text;
    if (text === undefined) {
      throw new LlmOutputError('The response has no text block', usage, model);
    }
    return { output: parseOutput(request, text, usage, model), model, usage };
  }
}

function parseOutput<T>(
  request: LlmRequest<T>,
  text: string,
  usage: LlmUsage,
  model: string,
): T {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new LlmOutputError('The response is not valid JSON', usage, model);
  }
  // The JSON schema sent to the API can't express every zod rule
  // (refinements, string lengths), so validate again here.
  const result = request.schema.safeParse(json);
  if (!result.success) {
    throw new LlmOutputError(
      `The response does not match the ${request.purpose} schema: ${result.error.message}`,
      usage,
      model,
    );
  }
  return result.data;
}

function toUsage(usage: Anthropic.Beta.BetaUsage): LlmUsage {
  return {
    inputTokens: usage.input_tokens,
    cacheReadTokens: usage.cache_read_input_tokens ?? 0,
    cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
    outputTokens: usage.output_tokens,
  };
}
