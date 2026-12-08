import type { IngestJobRequest, JobDraft, JobSource } from '@harpoon/contracts';

/** A posting as fetched, before parsing. */
export interface RawPosting {
  source: JobSource;
  /** Human label for where it came from: "Pasted text", a hostname, a feed name. */
  sourceName: string;
  sourceUrl: string | null;
  externalId: string | null;
  text: string;
}

/**
 * Where postings come from. Phase 1 has pasted text and pasted URLs;
 * later adapters read official feeds or alerts only (never scraping).
 */
export interface SourceAdapter {
  readonly id: string;
  canHandle(request: IngestJobRequest): boolean;
  fetch(request: IngestJobRequest): Promise<RawPosting>;
  /**
   * Structured sources can skip the LLM parser by returning a draft.
   * Return null (or omit) to have the posting parsed from its text.
   */
  normalize?(raw: RawPosting): JobDraft | null;
}

export const SOURCE_ADAPTERS = Symbol('SOURCE_ADAPTERS');
