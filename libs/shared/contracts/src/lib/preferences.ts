import { z } from 'zod';
import {
  CountryCodeSchema,
  CurrencySchema,
  SalaryPeriodSchema,
  SenioritySchema,
  WorkModeSchema,
} from './common';

export const MoneySchema = z.object({
  amount: z.number().int().positive(),
  currency: CurrencySchema,
  period: SalaryPeriodSchema,
});
export type Money = z.infer<typeof MoneySchema>;

export const PreferencesSchema = z.object({
  countries: z.array(CountryCodeSchema).min(1).max(30),
  workModes: z.array(WorkModeSchema).min(1),
  /** Gross minimum. Jobs that state a lower maximum get a red flag. */
  minSalary: MoneySchema.optional(),
  seniority: z.array(SenioritySchema).min(1),
  euCitizen: z.boolean(),
  needsVisaSponsorship: z.boolean(),
  /** Free-text deal-breakers passed to the scorer, e.g. "on-call rotations". */
  dealBreakers: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
});
export type Preferences = z.infer<typeof PreferencesSchema>;
