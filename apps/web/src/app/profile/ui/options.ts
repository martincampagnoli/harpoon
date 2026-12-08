import type {
  Currency,
  LanguageLevel,
  SalaryPeriod,
  Seniority,
  WorkMode,
} from '@harpoon/contracts';

export interface Option<T extends string> {
  value: T;
  label: string;
}

export const WORK_MODES: Option<WorkMode>[] = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'ONSITE', label: 'On-site' },
];

export const SENIORITIES: Option<Seniority>[] = [
  { value: 'JUNIOR', label: 'Junior' },
  { value: 'MID', label: 'Mid' },
  { value: 'SENIOR', label: 'Senior' },
  { value: 'LEAD', label: 'Lead' },
  { value: 'PRINCIPAL', label: 'Principal' },
];

export const SKILL_LEVELS: Option<
  'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'
>[] = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
  { value: 'EXPERT', label: 'Expert' },
];

export const LANGUAGE_LEVELS: Option<LanguageLevel>[] = [
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
].map((l) => ({ value: l as LanguageLevel, label: l }));
LANGUAGE_LEVELS.push({ value: 'NATIVE', label: 'Native' });

export const LANGUAGES: Option<string>[] = [
  { value: 'en', label: 'English' },
  { value: 'pl', label: 'Polish' },
  { value: 'et', label: 'Estonian' },
  { value: 'lt', label: 'Lithuanian' },
  { value: 'lv', label: 'Latvian' },
  { value: 'ru', label: 'Russian' },
  { value: 'de', label: 'German' },
  { value: 'fi', label: 'Finnish' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'it', label: 'Italian' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'uk', label: 'Ukrainian' },
];

/** The target markets first, then common EU neighbours. */
export const COUNTRIES: Option<string>[] = [
  { value: 'PL', label: 'Poland' },
  { value: 'EE', label: 'Estonia' },
  { value: 'LT', label: 'Lithuania' },
  { value: 'LV', label: 'Latvia' },
  { value: 'FI', label: 'Finland' },
  { value: 'DE', label: 'Germany' },
  { value: 'CZ', label: 'Czechia' },
  { value: 'SE', label: 'Sweden' },
  { value: 'NL', label: 'Netherlands' },
  { value: 'ES', label: 'Spain' },
  { value: 'PT', label: 'Portugal' },
  { value: 'IE', label: 'Ireland' },
];

export const CURRENCIES: Currency[] = ['PLN', 'EUR', 'USD', 'GBP'];

export const SALARY_PERIODS: Option<SalaryPeriod>[] = [
  { value: 'MONTH', label: 'per month' },
  { value: 'YEAR', label: 'per year' },
  { value: 'HOUR', label: 'per hour' },
];
