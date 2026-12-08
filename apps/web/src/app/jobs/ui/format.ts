import type { JobDetail, LanguageLevel, WorkMode } from '@harpoon/contracts';

const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const regions = new Intl.DisplayNames(['en'], { type: 'region' });
const languages = new Intl.DisplayNames(['en'], { type: 'language' });

const PERIOD: Record<string, string> = {
  HOUR: 'hour',
  MONTH: 'month',
  YEAR: 'year',
};

/** "5,500–7,000 EUR / month", "from 20,000 PLN / month", or null. */
export function formatSalary(salary: JobDetail['salary']): string | null {
  if (!salary) return null;
  const { min, max, currency, period } = salary;
  const range =
    min !== null && max !== null
      ? min === max
        ? number.format(min)
        : `${number.format(min)}–${number.format(max)}`
      : min !== null
        ? `from ${number.format(min)}`
        : max !== null
          ? `up to ${number.format(max)}`
          : null;
  return range ? `${range} ${currency} / ${PERIOD[period]}` : null;
}

export function workModeLabel(mode: WorkMode | null): string | null {
  return mode
    ? { REMOTE: 'Remote', HYBRID: 'Hybrid', ONSITE: 'On-site' }[mode]
    : null;
}

export function countryName(code: string | null): string | null {
  return code ? (regions.of(code) ?? code) : null;
}

export function languageLabel(code: string, level: LanguageLevel): string {
  const name = languages.of(code) ?? code;
  return `${name} ${level === 'NATIVE' ? 'native' : level}`;
}

/** "Tallinn, Estonia" without repeating the country. */
export function formatLocation(
  job: Pick<JobDetail, 'location' | 'countryCode'>,
): string {
  const country = countryName(job.countryCode);
  return country && !job.location.toLowerCase().includes(country.toLowerCase())
    ? `${job.location}, ${country}`
    : job.location;
}
