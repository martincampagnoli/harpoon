import { UpdateProfileRequestSchema } from '@harpoon/contracts';
import {
  emptyProfileForm,
  newExperience,
  ProfileFormSchema,
  toProfileForm,
  toRequestInput,
} from './profile-form.model';
import { sampleProfile } from './sample-profile';

describe('profile form model', () => {
  it('round-trips a stored profile without changing it', () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { updatedAt: _, ...stored } = sampleProfile();
    const back = UpdateProfileRequestSchema.parse(
      toRequestInput(toProfileForm(sampleProfile())),
    );
    expect(back).toEqual(stored);
  });

  it('starts new users with sensible defaults for the target markets', () => {
    const form = toProfileForm(null);
    expect(form.preferences.countries).toEqual(['PL', 'EE', 'LT']);
    expect(form.masterCv.experience).toEqual([]);
  });

  it('turns blanks back into "not set"', () => {
    const form = toProfileForm(sampleProfile());
    form.masterCv.location = '  ';
    form.masterCv.experience[0].to = '';
    form.preferences.minSalary.amount = null;

    const input = toRequestInput(form) as {
      masterCv: { location?: string; experience: { to: string | null }[] };
      preferences: { minSalary?: unknown };
    };
    expect(input.masterCv.location).toBeUndefined();
    expect(input.masterCv.experience[0].to).toBeNull();
    expect(input.preferences.minSalary).toBeUndefined();
  });

  it('reports contract errors at the same paths the form uses', () => {
    const form = emptyProfileForm();
    form.masterCv.experience = [
      { ...newExperience(), from: '2024-05', to: '2023-01' },
    ];
    form.preferences.countries = [];

    const result = ProfileFormSchema.safeParse(form);
    const paths = result.error?.issues.map((i) => i.path.join('.')) ?? [];

    expect(paths).toContain('masterCv.fullName');
    expect(paths).toContain('masterCv.experience.0.company');
    expect(paths).toContain('masterCv.experience.0.to');
    expect(paths).toContain('preferences.countries');
  });

  it('gives new CV items unique ids', () => {
    const a = newExperience();
    const b = newExperience();
    expect(a.id).not.toBe(b.id);
    expect(a.id).toMatch(/^exp-[a-z0-9]{8}$/);
  });
});
