import { Injectable } from '@nestjs/common';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface EnsureUserInput {
  id: string;
  email: string | null;
  name: string | null;
  isDemo: boolean;
  isOwner: boolean;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates the user on first sign-in and keeps owner/demo flags in sync
   * with the current auth token and OWNER_EMAILS.
   */
  ensure(input: EnsureUserInput): Promise<User> {
    const { id, ...data } = input;
    return this.prisma.user.upsert({
      where: { id },
      create: { id, ...data },
      update: data,
    });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }
}
