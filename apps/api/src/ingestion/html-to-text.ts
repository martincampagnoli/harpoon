import { JOB_TEXT_MAX } from '@harpoon/contracts';

/**
 * Turns a job page into plain text for the parser. Prefers the page's
 * schema.org JobPosting (JSON-LD), which most job boards publish for
 * search engines; falls back to the visible text.
 */
export function pageToPostingText(html: string): string {
  const text = jobPostingFromJsonLd(html) ?? visibleText(html);
  return text.slice(0, JOB_TEXT_MAX);
}

type Json = Record<string, unknown>;

function jobPostingFromJsonLd(html: string): string | null {
  const scripts = html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const [, body] of scripts) {
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      continue;
    }
    const posting = findJobPosting(data);
    if (posting) return describe(posting);
  }
  return null;
}

function findJobPosting(data: unknown): Json | null {
  if (Array.isArray(data)) {
    for (const item of data) {
      const found = findJobPosting(item);
      if (found) return found;
    }
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const obj = data as Json;
  const type = obj['@type'];
  if (
    type === 'JobPosting' ||
    (Array.isArray(type) && type.includes('JobPosting'))
  ) {
    return obj;
  }
  return findJobPosting(obj['@graph']);
}

function describe(posting: Json): string {
  const str = (v: unknown) => (typeof v === 'string' ? v : null);
  const org = posting['hiringOrganization'] as Json | undefined;
  const locations = [posting['jobLocation']].flat().filter(Boolean) as Json[];
  const salary = posting['baseSalary'] as Json | undefined;
  const salaryValue = salary?.['value'] as Json | undefined;

  const lines = [
    str(posting['title']),
    org && str(org['name']) ? `Company: ${str(org['name'])}` : null,
    ...locations.map((l) => {
      const a = l['address'] as Json | undefined;
      const parts = [
        a?.['addressLocality'],
        a?.['addressRegion'],
        a?.['addressCountry'],
      ]
        .map(str)
        .filter(Boolean);
      return parts.length ? `Location: ${parts.join(', ')}` : null;
    }),
    str(posting['jobLocationType']) === 'TELECOMMUTE' ? 'Remote' : null,
    [posting['employmentType']].flat().filter(Boolean).length
      ? `Employment: ${[posting['employmentType']].flat().join(', ')}`
      : null,
    salaryValue
      ? `Salary: ${[salaryValue['minValue'], salaryValue['maxValue']]
          .filter((v) => v !== undefined)
          .join('–')} ${str(salary?.['currency']) ?? ''} per ${
          str(salaryValue['unitText'])?.toLowerCase() ?? 'period'
        }`.trim()
      : null,
    str(posting['datePosted']) ? `Posted: ${str(posting['datePosted'])}` : null,
    '',
    visibleText(str(posting['description']) ?? ''),
  ];
  return lines
    .filter((l) => l !== null)
    .join('\n')
    .trim();
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function visibleText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg|head|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n• ')
    .replace(
      /<\/?(p|div|li|ul|ol|h[1-6]|section|article|tr|header|footer)\b[^>]*>/gi,
      '\n',
    )
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, code: string) => {
      if (code[0] === '#') {
        const n =
          code[1].toLowerCase() === 'x'
            ? parseInt(code.slice(2), 16)
            : parseInt(code.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : entity;
      }
      return ENTITIES[code.toLowerCase()] ?? entity;
    })
    .replace(/[ \t\f\v\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
