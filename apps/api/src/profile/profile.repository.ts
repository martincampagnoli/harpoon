import {
  type Profile,
  ProfileSchema,
  type UpdateProfileRequest,
} from '@harpoon/contracts';
import { Injectable } from '@nestjs/common';
import type { Profile as ProfileRow } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** A stored profile no longer matches the contract (e.g. after a schema change). */
export class CorruptProfileError extends Error {
  constructor(userId: string, detail: string) {
    super(`Stored profile for ${userId} is invalid: ${detail}`);
    this.name = 'CorruptProfileError';
  }
}

@Injectable()
export class ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(userId: string): Promise<Profile | null> {
    const row = await this.prisma.profile.findUnique({ where: { userId } });
    return row ? toProfile(row) : null;
  }

  /** Callers pass a request already validated by UpdateProfileRequestSchema. */
  async save(userId: string, input: UpdateProfileRequest): Promise<Profile> {
    const row = await this.prisma.profile.upsert({
      where: { userId },
      create: { userId, ...input },
      update: input,
    });
    return toProfile(row);
  }
}

/** JSON columns are validated on the way out too: the database can't. */
function toProfile(row: ProfileRow): Profile {
  const result = ProfileSchema.safeParse({
    masterCv: row.masterCv,
    preferences: row.preferences,
    updatedAt: row.updatedAt.toISOString(),
  });
  if (!result.success) {
    throw new CorruptProfileError(row.userId, result.error.message);
  }
  return result.data;
}
