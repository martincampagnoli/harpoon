import { describe, expect, it, vi } from 'vitest';
import { type SafeFetchDeps, safeFetchPage, UrlFetchError } from './safe-fetch';

function html(
  body: string,
  status = 200,
  headers: Record<string, string> = {},
) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', ...headers },
  });
}

function deps(
  routes: Record<string, () => Response>,
  dns: Record<string, string[]> = {},
): SafeFetchDeps & { fetch: ReturnType<typeof vi.fn> } {
  return {
    fetch: vi.fn(async (url: RequestInfo | URL) => {
      const route = routes[url.toString()];
      return route ? route() : new Response('', { status: 404 });
    }),
    resolve: async (host) => dns[host] ?? ['93.184.215.14'],
  };
}

const fail = (p: Promise<unknown>) =>
  p.then(
    () => {
      throw new Error('expected a failure');
    },
    (e: unknown) => e as UrlFetchError,
  );

describe('safeFetchPage', () => {
  it('fetches a public page with our user agent and manual redirects', async () => {
    const d = deps({ 'https://jobs.example/1': () => html('<p>Job</p>') });

    const page = await safeFetchPage('https://jobs.example/1', d);

    expect(page).toMatchObject({
      url: 'https://jobs.example/1',
      body: '<p>Job</p>',
    });
    const [, init] = d.fetch.mock.lastCall ?? [];
    expect(init).toMatchObject({
      redirect: 'manual',
      headers: { 'user-agent': 'HarpoonBot/0.1' },
    });
  });

  it.each([
    ['file:///etc/passwd', 'BLOCKED'],
    ['http://127.0.0.1/admin', 'BLOCKED'],
    ['http://169.254.169.254/computeMetadata/v1/', 'BLOCKED'],
    ['http://[::1]/', 'BLOCKED'],
    ['https://jobs.example:8443/1', 'BLOCKED'],
    ['https://user:pw@jobs.example/1', 'BLOCKED'],
  ])('refuses %s', async (url, reason) => {
    const d = deps({});
    expect((await fail(safeFetchPage(url, d))).reason).toBe(reason);
    expect(d.fetch).not.toHaveBeenCalled();
  });

  it('refuses hostnames that resolve to private addresses', async () => {
    const d = deps({}, { 'intranet.example': ['10.0.0.5'] });
    expect(
      (await fail(safeFetchPage('https://intranet.example/', d))).reason,
    ).toBe('BLOCKED');
  });

  it('re-checks every redirect target', async () => {
    const d = deps({
      'https://jobs.example/1': () =>
        html('', 302, { location: 'http://169.254.169.254/latest/meta-data' }),
    });
    expect(
      (await fail(safeFetchPage('https://jobs.example/1', d))).reason,
    ).toBe('BLOCKED');
  });

  it('follows a safe redirect and reports the final URL', async () => {
    const d = deps({
      'https://jobs.example/1': () => html('', 301, { location: '/jobs/1' }),
      'https://jobs.example/jobs/1': () => html('<p>Moved</p>'),
    });
    expect((await safeFetchPage('https://jobs.example/1', d)).url).toBe(
      'https://jobs.example/jobs/1',
    );
  });

  it('respects robots.txt', async () => {
    const d = deps({
      'https://jobs.example/robots.txt': () =>
        new Response('User-agent: *\nDisallow: /offers', { status: 200 }),
      'https://jobs.example/offers/1': () => html('<p>Job</p>'),
    });
    expect(
      (await fail(safeFetchPage('https://jobs.example/offers/1', d))).reason,
    ).toBe('ROBOTS');
  });

  it('rejects non-HTML content and error statuses', async () => {
    const d = deps({
      'https://jobs.example/cv.pdf': () =>
        new Response('%PDF', {
          headers: { 'content-type': 'application/pdf' },
        }),
      'https://jobs.example/login': () => html('', 403),
    });
    expect(
      (await fail(safeFetchPage('https://jobs.example/cv.pdf', d))).reason,
    ).toBe('NOT_HTML');
    expect(
      (await fail(safeFetchPage('https://jobs.example/login', d))).reason,
    ).toBe('HTTP');
  });

  it('stops reading pages over 2 MB', async () => {
    const d = deps({
      'https://jobs.example/huge': () => html('x'.repeat(2 * 1024 * 1024 + 1)),
    });
    expect(
      (await fail(safeFetchPage('https://jobs.example/huge', d))).reason,
    ).toBe('TOO_LARGE');
  });
});
