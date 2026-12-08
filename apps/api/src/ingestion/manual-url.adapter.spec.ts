import { describe, expect, it, vi } from 'vitest';
import { canonicalUrl, ManualUrlAdapter } from './manual-url.adapter';

const posting = `<h1>Senior Angular Engineer</h1><p>${'Build payment UIs with Angular and NestJS. '.repeat(3)}</p>`;

function adapterServing(body: string) {
  return new ManualUrlAdapter({
    fetch: vi.fn(async (url: RequestInfo | URL) =>
      url.toString().endsWith('/robots.txt')
        ? new Response('', { status: 404 })
        : new Response(body, { headers: { 'content-type': 'text/html' } }),
    ),
    resolve: async () => ['93.184.215.14'],
  });
}

describe('ManualUrlAdapter', () => {
  it('handles URL requests only', () => {
    const adapter = adapterServing(posting);
    expect(adapter.canHandle({ url: 'https://x.example/1' })).toBe(true);
    expect(adapter.canHandle({ text: 'x'.repeat(100) })).toBe(false);
  });

  it('turns the page into a raw posting with a clean source URL', async () => {
    const raw = await adapterServing(posting).fetch({
      url: 'https://www.jobs.example/o/1?utm_source=li&id=7#apply',
    });
    expect(raw).toMatchObject({
      source: 'MANUAL_URL',
      sourceName: 'jobs.example',
      sourceUrl: 'https://www.jobs.example/o/1?id=7',
      externalId: null,
    });
    expect(raw.text).toContain('Senior Angular Engineer');
  });

  it('asks for pasted text when the page has no readable posting', async () => {
    await expect(
      adapterServing('<div id="app"></div>').fetch({
        url: 'https://spa.example/1',
      }),
    ).rejects.toThrow(/Paste the text instead/);
  });
});

describe('canonicalUrl', () => {
  it('drops tracking parameters and fragments, keeps the rest', () => {
    expect(
      canonicalUrl(
        'https://a.example/x?gclid=1&page=2&utm_medium=x&fbclid=3#top',
      ),
    ).toBe('https://a.example/x?page=2');
  });
});
