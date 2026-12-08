import { BadRequestException } from '@nestjs/common';
import { ListJobsQuerySchema } from '@harpoon/contracts';
import { describe, expect, it } from 'vitest';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(ListJobsQuerySchema);

  it('returns the parsed, coerced value', () => {
    expect(pipe.transform({ minScore: '70' })).toEqual({
      minScore: 70,
      sort: 'score',
    });
  });

  it('throws 400 with field paths on invalid input', () => {
    try {
      pipe.transform({ minScore: '150' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      const body = (error as BadRequestException).getResponse() as {
        issues: { path: string }[];
      };
      expect(body.issues[0].path).toBe('minScore');
    }
  });
});
