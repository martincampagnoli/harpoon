import {
  type Currency,
  type LanguageLevel,
  type Profile,
  type SalaryPeriod,
  type Seniority,
  UpdateProfileRequestSchema,
  type WorkMode,
} from '@harpoon/contracts';
import { z } from 'zod';

type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';

/*
 * The form edits this model. It mirrors UpdateProfileRequest exactly, path
 * for path, except that "not set" is '' or null instead of a missing key
 * (form fields need a value to bind to). toRequestInput() turns it back
 * into the contract shape, so the contract's validation errors land on the
 * right form fields.
 */

export interface SkillForm {
  name: string;
  level: SkillLevel;
  years: number | null;
}

export interface AchievementForm {
  id: string;
  text: string;
  metrics: string;
  skills: string[];
}

export interface ExperienceForm {
  id: string;
  company: string;
  role: string;
  location: string;
  from: string;
  /** '' = current role */
  to: string;
  summary: string;
  achievements: AchievementForm[];
}

export interface EducationForm {
  id: string;
  institution: string;
  degree: string;
  from: string;
  to: string;
}

export interface ProfileForm {
  masterCv: {
    fullName: string;
    headline: string;
    summary: string;
    location: string;
    links: string[];
    skills: SkillForm[];
    experience: ExperienceForm[];
    languages: { code: string; level: LanguageLevel }[];
    education: EducationForm[];
  };
  preferences: {
    countries: string[];
    workModes: WorkMode[];
    minSalary: {
      amount: number | null;
      currency: Currency;
      period: SalaryPeriod;
    };
    seniority: Seniority[];
    euCitizen: boolean;
    needsVisaSponsorship: boolean;
    dealBreakers: string[];
  };
}

/** Short random ids for new CV items; tailored CVs cite them later. */
export function newItemId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export const newSkill = (): SkillForm => ({
  name: '',
  level: 'ADVANCED',
  years: null,
});

export const newAchievement = (): AchievementForm => ({
  id: newItemId('ach'),
  text: '',
  metrics: '',
  skills: [],
});

export const newExperience = (): ExperienceForm => ({
  id: newItemId('exp'),
  company: '',
  role: '',
  location: '',
  from: '',
  to: '',
  summary: '',
  achievements: [newAchievement()],
});

export const newEducation = (): EducationForm => ({
  id: newItemId('edu'),
  institution: '',
  degree: '',
  from: '',
  to: '',
});

export function emptyProfileForm(): ProfileForm {
  return {
    masterCv: {
      fullName: '',
      headline: '',
      summary: '',
      location: '',
      links: [],
      skills: [],
      experience: [],
      languages: [{ code: 'en', level: 'B2' }],
      education: [],
    },
    preferences: {
      countries: ['PL', 'EE', 'LT'],
      workModes: ['REMOTE', 'HYBRID'],
      minSalary: { amount: null, currency: 'PLN', period: 'MONTH' },
      seniority: ['SENIOR'],
      euCitizen: true,
      needsVisaSponsorship: false,
      dealBreakers: [],
    },
  };
}

export function toProfileForm(profile: Profile | null): ProfileForm {
  if (!profile) return emptyProfileForm();
  const { masterCv: cv, preferences: prefs } = profile;
  return {
    masterCv: {
      fullName: cv.fullName,
      headline: cv.headline,
      summary: cv.summary,
      location: cv.location ?? '',
      links: [...cv.links],
      skills: cv.skills.map((s) => ({ ...s, years: s.years ?? null })),
      experience: cv.experience.map((e) => ({
        id: e.id,
        company: e.company,
        role: e.role,
        location: e.location ?? '',
        from: e.from,
        to: e.to ?? '',
        summary: e.summary ?? '',
        achievements: e.achievements.map((a) => ({
          id: a.id,
          text: a.text,
          metrics: a.metrics ?? '',
          skills: [...a.skills],
        })),
      })),
      languages: cv.languages.map((l) => ({ ...l })),
      education: cv.education.map((e) => ({
        ...e,
        from: e.from ?? '',
        to: e.to ?? '',
      })),
    },
    preferences: {
      countries: [...prefs.countries],
      workModes: [...prefs.workModes],
      minSalary: prefs.minSalary
        ? { ...prefs.minSalary }
        : emptyProfileForm().preferences.minSalary,
      seniority: [...prefs.seniority],
      euCitizen: prefs.euCitizen,
      needsVisaSponsorship: prefs.needsVisaSponsorship,
      dealBreakers: [...prefs.dealBreakers],
    },
  };
}

const opt = (s: string) => (s.trim() === '' ? undefined : s);

/** Back to the contract's input shape (not yet validated). */
export function toRequestInput(form: ProfileForm): unknown {
  const { masterCv: cv, preferences: prefs } = form;
  return {
    masterCv: {
      ...cv,
      location: opt(cv.location),
      skills: cv.skills.map((s) => ({ ...s, years: s.years ?? undefined })),
      experience: cv.experience.map((e) => ({
        ...e,
        location: opt(e.location),
        to: opt(e.to) ?? null,
        summary: opt(e.summary),
        achievements: e.achievements.map((a) => ({
          ...a,
          metrics: opt(a.metrics),
        })),
      })),
      education: cv.education.map((e) => ({
        ...e,
        from: opt(e.from),
        to: opt(e.to),
      })),
    },
    preferences: {
      ...prefs,
      minSalary:
        prefs.minSalary.amount === null ? undefined : { ...prefs.minSalary },
    },
  };
}

/**
 * The shared contract, applied to the form model: the browser enforces
 * exactly the rules the API enforces.
 */
export const ProfileFormSchema = z.preprocess(
  (value) => toRequestInput(value as ProfileForm),
  UpdateProfileRequestSchema,
);
