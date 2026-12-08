import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { FakeProvider } from './fake.provider';
import { type LlmRequest, LlmOutputError, ZERO_USAGE } from './llm.types';

const Answer = z.object({ answer: z.string().min(1) });

const request: LlmRequest<z.infer<typeof Answer>> = {
  purpose: 'PARSE_JOB',
  system: 'Parse.',
  input: 'Senior Angular Engineer at Kalev Payments',
  schema: Answer,
};

describe('FakeProvider', () => {
  it('answers from the responder registered for the purpose, at no cost', async () => {
    const fake = new FakeProvider({
      PARSE_JOB: (req) => ({ answer: req.input.split(' at ')[1] }),
    });

    await expect(fake.generate(request)).resolves.toEqual({
      output: { answer: 'Kalev Payments' },
      model: 'fake',
      usage: ZERO_USAGE,
    });
  });

  it('lets responders be registered later', async () => {
    const fake = new FakeProvider().respond('PARSE_JOB', () => ({
      answer: 'x',
    }));
    await expect(fake.generate(request)).resolves.toMatchObject({
      output: { answer: 'x' },
    });
  });

  it('fails clearly when no responder exists for the purpose', async () => {
    await expect(new FakeProvider().generate(request)).rejects.toThrow(
      'FakeProvider has no responder for PARSE_JOB',
    );
  });

  it('validates canned answers against the schema, like real output', async () => {
    const fake = new FakeProvider({ PARSE_JOB: () => ({ answer: '' }) });
    await expect(fake.generate(request)).rejects.toBeInstanceOf(LlmOutputError);
  });
});
