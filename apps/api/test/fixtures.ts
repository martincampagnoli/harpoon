import type { UpdateProfileRequest } from '@harpoon/contracts';

/** A small, valid profile for tests. */
export function sampleProfileInput(): UpdateProfileRequest {
  return {
    masterCv: {
      fullName: 'Alex Demo',
      headline: 'Senior Angular Engineer moving to full stack',
      summary: 'Eight years building large Angular apps; NestJS since 2024.',
      links: [],
      skills: [
        { name: 'Angular', level: 'EXPERT', years: 8 },
        { name: 'NestJS', level: 'INTERMEDIATE', years: 2 },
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
              skills: ['Angular'],
            },
          ],
        },
      ],
      languages: [{ code: 'en', level: 'C1' }],
      education: [],
    },
    preferences: {
      countries: ['PL', 'EE', 'LT'],
      workModes: ['REMOTE', 'HYBRID'],
      minSalary: { amount: 20_000, currency: 'PLN', period: 'MONTH' },
      seniority: ['SENIOR'],
      euCitizen: true,
      needsVisaSponsorship: false,
      dealBreakers: ['on-call rotations'],
    },
  };
}
