import { createHash } from 'node:crypto';
import type { JobDraft } from '@harpoon/contracts';

const normalize = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Same company, title and location means the same posting, wherever it was
 * found (pasted twice, or once as a link and once as text).
 */
export function dedupeHash(
  draft: Pick<JobDraft, 'company' | 'title' | 'location'>,
): string {
  const key = [draft.company, draft.title, draft.location]
    .map(normalize)
    .join('|');
  return createHash('sha256').update(key).digest('hex');
}
