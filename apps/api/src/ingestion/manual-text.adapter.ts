import type { IngestJobRequest } from '@harpoon/contracts';
import { Injectable } from '@nestjs/common';
import type { RawPosting, SourceAdapter } from './source-adapter';

@Injectable()
export class ManualTextAdapter implements SourceAdapter {
  readonly id = 'manual-text';

  canHandle(request: IngestJobRequest): boolean {
    return 'text' in request;
  }

  async fetch(request: IngestJobRequest): Promise<RawPosting> {
    if (!('text' in request)) throw new Error('ManualTextAdapter needs text');
    return {
      source: 'MANUAL_TEXT',
      sourceName: 'Pasted text',
      sourceUrl: null,
      externalId: null,
      text: request.text,
    };
  }
}
