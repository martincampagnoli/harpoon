import type { JobDraft } from '@harpoon/contracts';
import type { FakeResponder } from '../fake.provider';

/**
 * Deterministic stand-in for the LLM job parser: good enough for the demo
 * and for tests, using simple patterns over the posting text.
 */
export const fakeParseJob: FakeResponder = (request) =>
  parsePostingHeuristically(
    request.input.replace(/^<posting>\n?|\n?<\/posting>$/g, ''),
  );

const KNOWN_TECH = [
  'Angular',
  'React',
  'Vue',
  'TypeScript',
  'JavaScript',
  'RxJS',
  'NgRx',
  'Node.js',
  'NestJS',
  'Express',
  'GraphQL',
  'PostgreSQL',
  'MySQL',
  'MongoDB',
  'Redis',
  'Docker',
  'Kubernetes',
  'AWS',
  'GCP',
  'Azure',
  'Firebase',
  'Java',
  'Kotlin',
  'Python',
  'Go',
  'C#',
  '.NET',
  'Playwright',
  'Cypress',
  'Jest',
  'Vitest',
  'Nx',
  'Tailwind',
  'Sass',
  'Prisma',
];

const CITIES: [RegExp, string, string][] = [
  [/warsaw|warszawa/i, 'Warsaw', 'PL'],
  [/krak[oó]w|cracow/i, 'Kraków', 'PL'],
  [/wroc[lł]aw/i, 'Wrocław', 'PL'],
  [/gda[nń]sk/i, 'Gdańsk', 'PL'],
  [/pozna[nń]/i, 'Poznań', 'PL'],
  [/tallinn/i, 'Tallinn', 'EE'],
  [/tartu/i, 'Tartu', 'EE'],
  [/vilnius/i, 'Vilnius', 'LT'],
  [/kaunas/i, 'Kaunas', 'LT'],
  [/riga/i, 'Riga', 'LV'],
];

const LANGUAGES: [string, string][] = [
  ['polish', 'pl'],
  ['estonian', 'et'],
  ['lithuanian', 'lt'],
  ['english', 'en'],
];

export function parsePostingHeuristically(text: string): JobDraft {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const titleLine = lines[0] ?? 'Untitled role';
  const atMatch = /^(.*?)\s+(?:at|@)\s+(.+?)[.!]?$/i.exec(titleLine);
  const companyLine = /^company:\s*(.+)$/im.exec(text)?.[1];

  const city = CITIES.find(([re]) => re.test(text));
  const remote = /\b(fully )?remote\b/i.test(text);
  const hybrid = /\bhybrid\b/i.test(text);
  const salary =
    /(\d[\d\s.,]{2,})\s*[-–]\s*(\d[\d\s.,]{2,})\s*(PLN|EUR|USD|GBP|zł)/i.exec(
      text,
    );
  const toInt = (s: string) => parseInt(s.replace(/[^\d]/g, ''), 10);

  return {
    title: clip(atMatch?.[1] ?? titleLine),
    company: clip(companyLine ?? atMatch?.[2] ?? 'Unknown company'),
    location: city?.[1] ?? (remote ? 'Remote' : 'Unknown'),
    countryCode: city?.[2] ?? null,
    workMode: hybrid ? 'HYBRID' : remote ? 'REMOTE' : city ? 'ONSITE' : null,
    stack: KNOWN_TECH.filter((t) =>
      new RegExp(
        `(^|[^\\w.#])${t.replace(/[.#+]/g, '\\$&')}(?![\\w#])`,
        'i',
      ).test(text),
    ),
    salary: salary
      ? {
          min: toInt(salary[1]),
          max: Math.max(toInt(salary[1]), toInt(salary[2])),
          currency:
            salary[3].toLowerCase() === 'zł'
              ? 'PLN'
              : (salary[3].toUpperCase() as 'PLN'),
          period: /\b(hour|h)\b|\/h\b/i.test(text)
            ? 'HOUR'
            : /\byear|annual/i.test(text)
              ? 'YEAR'
              : 'MONTH',
        }
      : null,
    languageReqs: LANGUAGES.filter(([name]) =>
      new RegExp(`\\b${name}\\b`, 'i').test(text),
    ).map(([name, code]) => ({
      code,
      level: code === 'en' ? 'B2' : 'C1',
      // "Polish is a plus" / "nice to have: Polish" mark it optional.
      required: !new RegExp(
        `(nice to have|a plus|bonus)[^.\\n]*\\b${name}\\b|\\b${name}\\b[^.\\n]*(nice to have|a plus|bonus)`,
        'i',
      ).test(text),
    })),
    seniority: /\b(principal|staff)\b/i.test(titleLine)
      ? 'PRINCIPAL'
      : /\blead\b/i.test(titleLine)
        ? 'LEAD'
        : /\bsenior|\bsr\.?\b/i.test(titleLine)
          ? 'SENIOR'
          : /\bjunior|\bjr\.?\b/i.test(titleLine)
            ? 'JUNIOR'
            : /\bmid|regular\b/i.test(titleLine)
              ? 'MID'
              : null,
    postedAt: null,
  };
}

const clip = (s: string) => s.trim().slice(0, 200) || 'Unknown';
