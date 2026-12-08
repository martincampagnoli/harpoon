import { describe, expect, it } from 'vitest';
import { dedupeHash } from './dedupe';

const job = {
  company: 'Kalev Payments',
  title: 'Senior Angular Engineer',
  location: 'Tallinn',
};

describe('dedupeHash', () => {
  it('ignores case, punctuation, spacing and accents', () => {
    expect(
      dedupeHash({
        company: 'KALEV  payments!',
        title: 'Senior angular engineer',
        location: 'Tallinn ',
      }),
    ).toBe(dedupeHash(job));
    expect(dedupeHash({ ...job, location: 'Kraków' })).toBe(
      dedupeHash({ ...job, location: 'krakow' }),
    );
  });

  it('separates different postings', () => {
    expect(dedupeHash({ ...job, location: 'Tartu' })).not.toBe(dedupeHash(job));
  });
});
