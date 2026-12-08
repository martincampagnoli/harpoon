import type { Profile } from '@harpoon/contracts';

/** A small valid profile for tests. */
export function sampleProfile(): Profile {
  return {
    updatedAt: '2026-12-08T10:00:00.000Z',
    masterCv: {
      fullName: 'Alex Demo',
      headline: 'Senior Angular Engineer moving to full stack',
      summary: 'Eight years building large Angular apps; NestJS since 2024.',
      location: 'Warsaw, Poland',
      links: ['https://github.com/alex-demo'],
      skills: [
        { name: 'Angular', level: 'EXPERT', years: 8 },
        { name: 'NestJS', level: 'INTERMEDIATE' },
      ],
      experience: [
        {
          id: 'acme',
          company: 'Acme',
          role: 'Senior Frontend Engineer',
          from: '2021-03',
          to: null,
          achievements: [
            {
              id: 'acme-signals',
              text: 'Migrated a 400-component app to signals and zoneless change detection.',
              metrics: '-35% change detection time',
              skills: ['Angular'],
            },
          ],
        },
      ],
      languages: [{ code: 'en', level: 'C1' }],
      education: [],
    },
    preferences: {
      countries: ['PL', 'EE'],
      workModes: ['REMOTE'],
      minSalary: { amount: 20_000, currency: 'PLN', period: 'MONTH' },
      seniority: ['SENIOR'],
      euCitizen: true,
      needsVisaSponsorship: false,
      dealBreakers: [],
    },
  };
}
