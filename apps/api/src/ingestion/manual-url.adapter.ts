import { type IngestJobRequest, JOB_TEXT_MIN } from '@harpoon/contracts';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { pageToPostingText } from './html-to-text';
import {
  type SafeFetchDeps,
  defaultDeps,
  safeFetchPage,
  UrlFetchError,
} from './safe-fetch';
import type { RawPosting, SourceAdapter } from './source-adapter';

export const SAFE_FETCH_DEPS = Symbol('SAFE_FETCH_DEPS');

/**
 * A single fetch of a pasted link (see safeFetchPage for the rules). Pages
 * that need JavaScript or a login can't be read; the user pastes the text.
 */
@Injectable()
export class ManualUrlAdapter implements SourceAdapter {
  readonly id = 'manual-url';

  private readonly deps: SafeFetchDeps;

  constructor(@Optional() @Inject(SAFE_FETCH_DEPS) deps?: SafeFetchDeps) {
    this.deps = deps ?? defaultDeps;
  }

  canHandle(request: IngestJobRequest): boolean {
    return 'url' in request;
  }

  async fetch(request: IngestJobRequest): Promise<RawPosting> {
    if (!('url' in request)) throw new Error('ManualUrlAdapter needs a url');
    const page = await safeFetchPage(request.url, this.deps);
    const text = /text\/plain/i.test(page.contentType)
      ? page.body.trim()
      : pageToPostingText(page.body);
    if (text.length < JOB_TEXT_MIN) {
      throw new UrlFetchError(
        'NOT_HTML',
        'Could not find the posting on that page (it may need JavaScript). Paste the text instead.',
      );
    }
    const url = canonicalUrl(page.url);
    return {
      source: 'MANUAL_URL',
      sourceName: new URL(url).hostname.replace(/^www\./, ''),
      sourceUrl: url,
      externalId: null,
      text,
    };
  }
}

/** Drops tracking parameters and fragments so the same posting dedupes. */
export function canonicalUrl(input: string): string {
  const url = new URL(input);
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$|ref$|refid$|trk)/i.test(key)) {
      url.searchParams.delete(key);
    }
  }
  return url.toString();
}
