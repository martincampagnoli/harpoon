import { z } from 'zod';
import {
  ItemIdSchema,
  LanguageCodeSchema,
  LanguageLevelSchema,
  YearMonthSchema,
} from './common';

export const SkillLevelSchema = z.enum([
  'BEGINNER',
  'INTERMEDIATE',
  'ADVANCED',
  'EXPERT',
]);

export const SkillSchema = z.object({
  name: z.string().trim().min(1).max(60),
  level: SkillLevelSchema,
  years: z.number().min(0).max(50).optional(),
});
export type Skill = z.infer<typeof SkillSchema>;

/**
 * One concrete thing you did. Tailored CVs may only reorder and rephrase
 * achievements, and every bullet they produce must cite an achievement id.
 */
export const AchievementSchema = z.object({
  id: ItemIdSchema,
  text: z.string().trim().min(10).max(400),
  metrics: z.string().trim().max(200).optional(),
  skills: z.array(z.string().trim().min(1)).max(20).default([]),
});
export type Achievement = z.infer<typeof AchievementSchema>;

export const ExperienceSchema = z
  .object({
    id: ItemIdSchema,
    company: z.string().trim().min(1).max(120),
    role: z.string().trim().min(1).max(120),
    location: z.string().trim().max(120).optional(),
    from: YearMonthSchema,
    /** null = current role */
    to: YearMonthSchema.nullable(),
    summary: z.string().trim().max(600).optional(),
    achievements: z.array(AchievementSchema).max(30),
  })
  .refine((e) => e.to === null || e.to >= e.from, {
    message: 'End date must not be before start date',
    path: ['to'],
  });
export type Experience = z.infer<typeof ExperienceSchema>;

export const EducationSchema = z.object({
  id: ItemIdSchema,
  institution: z.string().trim().min(1).max(160),
  degree: z.string().trim().min(1).max(160),
  from: YearMonthSchema.optional(),
  to: YearMonthSchema.optional(),
});

export const SpokenLanguageSchema = z.object({
  code: LanguageCodeSchema,
  level: LanguageLevelSchema,
});
export type SpokenLanguage = z.infer<typeof SpokenLanguageSchema>;

export const MasterCvSchema = z
  .object({
    fullName: z.string().trim().min(1).max(120),
    headline: z.string().trim().min(1).max(160),
    summary: z.string().trim().min(1).max(1500),
    location: z.string().trim().max(120).optional(),
    links: z.array(z.url()).max(10).default([]),
    skills: z.array(SkillSchema).max(100),
    experience: z.array(ExperienceSchema).max(30),
    languages: z.array(SpokenLanguageSchema).max(10),
    education: z.array(EducationSchema).max(10).default([]),
  })
  .superRefine((cv, ctx) => {
    // Ids must be unique across the whole CV so citations are unambiguous.
    const seen = new Set<string>();
    const ids = [
      ...cv.experience.map((e, i) => ({
        id: e.id,
        path: ['experience', i, 'id'],
      })),
      ...cv.experience.flatMap((e, i) =>
        e.achievements.map((a, j) => ({
          id: a.id,
          path: ['experience', i, 'achievements', j, 'id'],
        })),
      ),
      ...cv.education.map((e, i) => ({
        id: e.id,
        path: ['education', i, 'id'],
      })),
    ];
    for (const { id, path } of ids) {
      if (seen.has(id)) {
        ctx.addIssue({ code: 'custom', message: `Duplicate id "${id}"`, path });
      }
      seen.add(id);
    }
  });
export type MasterCv = z.infer<typeof MasterCvSchema>;

/** All achievement ids, used to verify tailored-CV citations. */
export function achievementIds(cv: MasterCv): Set<string> {
  return new Set(cv.experience.flatMap((e) => e.achievements.map((a) => a.id)));
}
