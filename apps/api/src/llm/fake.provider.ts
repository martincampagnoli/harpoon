import {
  type LlmProvider,
  type LlmPurpose,
  type LlmRequest,
  type LlmResult,
  LlmOutputError,
  ZERO_USAGE,
} from './llm.types';

/** Produces a canned answer for one purpose. Must be deterministic. */
export type FakeResponder = (request: LlmRequest<unknown>) => unknown;

/**
 * No network, no cost: used by tests and by demo users. Answers come from
 * responders registered per purpose and are validated against the request
 * schema exactly like real model output, so fakes can't drift from the contract.
 */
export class FakeProvider implements LlmProvider {
  readonly name = 'fake';
  readonly model = 'fake';

  private readonly responders = new Map<LlmPurpose, FakeResponder>();

  constructor(responders: Partial<Record<LlmPurpose, FakeResponder>> = {}) {
    for (const [purpose, responder] of Object.entries(responders)) {
      this.responders.set(purpose as LlmPurpose, responder);
    }
  }

  /** Registers (or replaces) the responder for a purpose. */
  respond(purpose: LlmPurpose, responder: FakeResponder): this {
    this.responders.set(purpose, responder);
    return this;
  }

  async generate<T>(request: LlmRequest<T>): Promise<LlmResult<T>> {
    const responder = this.responders.get(request.purpose);
    if (!responder) {
      throw new LlmOutputError(
        `FakeProvider has no responder for ${request.purpose}`,
      );
    }
    const result = request.schema.safeParse(
      responder(request as LlmRequest<unknown>),
    );
    if (!result.success) {
      throw new LlmOutputError(
        `Fake ${request.purpose} response does not match the schema: ${result.error.message}`,
      );
    }
    return { output: result.data, model: this.model, usage: ZERO_USAGE };
  }
}
