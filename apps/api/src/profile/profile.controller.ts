import {
  type Profile,
  type UpdateProfileRequest,
  UpdateProfileRequestSchema,
} from '@harpoon/contracts';
import { Body, Controller, Get, NotFoundException, Put } from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../auth/auth-user';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ProfileRepository } from './profile.repository';

@Controller('profile')
export class ProfileController {
  constructor(private readonly profiles: ProfileRepository) {}

  /** 404 until the user saves a profile for the first time. */
  @Get()
  async get(@CurrentUser() user: AuthUser): Promise<Profile> {
    const profile = await this.profiles.find(user.uid);
    if (!profile) throw new NotFoundException('No profile yet');
    return profile;
  }

  @Put()
  put(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(UpdateProfileRequestSchema))
    body: UpdateProfileRequest,
  ): Promise<Profile> {
    return this.profiles.save(user.uid, body);
  }
}
