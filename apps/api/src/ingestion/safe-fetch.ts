import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { isPublicAddress } from './public-address';
import { isAllowedByRobots } from './robots';

export const USER_AGENT = 'HarpoonBot/0.1';

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10_000;
const MAX_BYTES = 2 * 1024 * 1024;

export type UrlFetchFailure =
  'BLOCKED' | 'ROBOTS' | 'HTTP' | 'TOO_LARGE' | 'NOT_HTML' | 'NETWORK';

/** Every message is safe to show the user, and suggests pasting the text. */
export class UrlFetchError extends Error {
  constructor(
    readonly reason: UrlFetchFailure,
    message: string,
  ) {
    super(message);
    this.name = 'UrlFetchError';
  }
}

export interface FetchedPage {
  /** Final URL after redirects. */
  url: string;
  contentType: string;
  body: string;
}

export interface SafeFetchDeps {
  fetch: typeof globalThis.fetch;
  resolve: (hostname: string) => Promise<string[]>;
}

export const defaultDeps: SafeFetchDeps = {
  fetch: (...args) => globalThis.fetch(...args),
  resolve: async (hostname) =>
    (await lookup(hostname, { all: true })).map((a) => a.address),
};

/**
 * One polite fetch of a user-supplied URL: http(s) on default ports only,
 * public addresses only (checked again on every redirect), robots.txt
 * honoured, 10 s and 2 MB caps.
 *
 * Residual risk: DNS can change between our lookup and fetch's own
 * (rebinding). Acceptable here; pin the resolved IP if this ever fetches
 * on behalf of untrusted users at scale.
 */
export async function safeFetchPage(
  input: string,
  deps: SafeFetchDeps = defaultDeps,
): Promise<FetchedPage> {
  let url = await checkUrl(input, deps);
  await checkRobots(url, deps);

  for (let redirects = 0; ; redirects++) {
    const response = await request(url, deps);
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || redirects >= MAX_REDIRECTS) {
        throw new UrlFetchError('HTTP', 'The page redirects too many times.');
      }
      url = await checkUrl(new URL(location, url).toString(), deps);
      continue;
    }
    if (!response.ok) {
      throw new UrlFetchError(
        'HTTP',
        `The site answered ${response.status}. It may need a login; paste the text instead.`,
      );
    }
    const contentType = response.headers.get('content-type') ?? '';
    if (!/text\/html|application\/xhtml|text\/plain/i.test(contentType)) {
      throw new UrlFetchError(
        'NOT_HTML',
        'That link is not a web page. Paste the posting text instead.',
      );
    }
    return {
      url: url.toString(),
      contentType,
      body: await readCapped(response),
    };
  }
}

async function checkUrl(input: string, deps: SafeFetchDeps): Promise<URL> {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new UrlFetchError('BLOCKED', 'That is not a valid URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new UrlFetchError(
      'BLOCKED',
      'Only http and https links are supported.',
    );
  }
  if (url.port !== '' || url.username || url.password) {
    throw new UrlFetchError(
      'BLOCKED',
      'Links with ports or credentials are not supported.',
    );
  }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  let addresses: string[];
  try {
    addresses = isIP(host) ? [host] : await deps.resolve(host);
  } catch {
    throw new UrlFetchError('NETWORK', `Could not find the site ${host}.`);
  }
  if (addresses.length === 0 || !addresses.every(isPublicAddress)) {
    throw new UrlFetchError('BLOCKED', 'That address is not a public website.');
  }
  return url;
}

async function checkRobots(url: URL, deps: SafeFetchDeps): Promise<void> {
  const robotsUrl = new URL('/robots.txt', url.origin);
  let response: Response;
  try {
    response = await request(robotsUrl, deps);
  } catch {
    return; // unreachable robots.txt: treat as no rules
  }
  if (response.status >= 500) {
    throw new UrlFetchError(
      'ROBOTS',
      'The site is not accepting automated requests right now. Paste the text instead.',
    );
  }
  if (!response.ok) return; // 4xx: no robots.txt, everything allowed
  const robots = await readCapped(response, 512 * 1024);
  if (!isAllowedByRobots(robots, USER_AGENT, url.pathname + url.search)) {
    throw new UrlFetchError(
      'ROBOTS',
      'This site asks bots not to read that page, so Harpoon will not. Paste the text instead.',
    );
  }
}

async function request(url: URL, deps: SafeFetchDeps): Promise<Response> {
  try {
    return await deps.fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        'user-agent': USER_AGENT,
        accept: 'text/html,application/xhtml+xml,text/plain;q=0.9',
      },
    });
  } catch {
    throw new UrlFetchError('NETWORK', 'Could not reach that page in time.');
  }
}

async function readCapped(
  response: Response,
  max = MAX_BYTES,
): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new UrlFetchError('TOO_LARGE', 'That page is too large to read.');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}
