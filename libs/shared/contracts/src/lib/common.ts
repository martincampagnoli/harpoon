import { z } from 'zod';

/** ISO 3166-1 alpha-2, upper case (e.g. "PL", "EE", "LT"). */
export const CountryCodeSchema = z
  .string()
  .regex(/^[A-Z]{2}$/, 'Use a two-letter ISO country code, e.g. PL');
export type CountryCode = z.infer<typeof CountryCodeSchema>;

/** Markets Harpoon is tuned for. Other countries are still valid input. */
export const TARGET_COUNTRIES = ['PL', 'EE', 'LT'] as const;

/** ISO 639-1 language code, lower case (e.g. "en", "pl"). */
export const LanguageCodeSchema = z
  .string()
  .regex(/^[a-z]{2}$/, 'Use a two-letter ISO language code, e.g. en');

/** CEFR levels plus native. */
export const LanguageLevelSchema = z.enum([
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
  'NATIVE',
]);
export type LanguageLevel = z.infer<typeof LanguageLevelSchema>;

export const LANGUAGE_LEVEL_ORDER: readonly LanguageLevel[] =
  LanguageLevelSchema.options;

/** True when `actual` meets or exceeds `required` on the CEFR scale. */
export function meetsLanguageLevel(
  actual: LanguageLevel,
  required: LanguageLevel,
): boolean {
  return (
    LANGUAGE_LEVEL_ORDER.indexOf(actual) >=
    LANGUAGE_LEVEL_ORDER.indexOf(required)
  );
}

export const CurrencySchema = z.enum(['PLN', 'EUR', 'USD', 'GBP']);
export type Currency = z.infer<typeof CurrencySchema>;

export const WorkModeSchema = z.enum(['REMOTE', 'HYBRID', 'ONSITE']);
export type WorkMode = z.infer<typeof WorkModeSchema>;

export const SalaryPeriodSchema = z.enum(['HOUR', 'MONTH', 'YEAR']);
export type SalaryPeriod = z.infer<typeof SalaryPeriodSchema>;

export const SenioritySchema = z.enum([
  'JUNIOR',
  'MID',
  'SENIOR',
  'LEAD',
  'PRINCIPAL',
]);
export type Seniority = z.infer<typeof SenioritySchema>;

/** Calendar month, "YYYY-MM". */
export const YearMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM, e.g. 2021-03');

/** Stable id for items the tailored CV must point back to. */
export const ItemIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9][a-z0-9-]*$/, 'Use lower-case letters, digits and dashes');
