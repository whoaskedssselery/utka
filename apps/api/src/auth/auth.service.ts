import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type { Credentials, User } from '@utka/shared';
import { compare, hash } from 'bcryptjs';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const ROUNDS = 12;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  /** Compared against when the user is unknown, so both failures take the same time. */
  private readonly decoy = hash('decoy-password', ROUNDS);

  constructor(private readonly prisma: PrismaService) {}

  async register({ username, password }: Credentials): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: { username, passwordHash: await hash(password, ROUNDS) },
        select: { id: true, username: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This name is taken');
      }
      throw error;
    }
  }

  async login({ username, password }: Credentials): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { username } });
    const matches = await compare(password, user?.passwordHash ?? (await this.decoy));
    if (!user || !matches) {
      this.logger.warn(`Failed login for "${username}"`);
      throw new UnauthorizedException('Wrong name or password');
    }
    return { id: user.id, username: user.username };
  }

  async me(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { id: true, username: true } });
    if (!user) throw new UnauthorizedException('Sign in first');
    return user;
  }
}
