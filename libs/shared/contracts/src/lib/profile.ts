import { z } from 'zod';
import { MasterCvSchema } from './master-cv';
import { PreferencesSchema } from './preferences';

export const UpdateProfileRequestSchema = z.object({
  masterCv: MasterCvSchema,
  preferences: PreferencesSchema,
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const ProfileSchema = UpdateProfileRequestSchema.extend({
  updatedAt: z.iso.datetime(),
});
export type Profile = z.infer<typeof ProfileSchema>;
