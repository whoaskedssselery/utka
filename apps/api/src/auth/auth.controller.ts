import { Body, Controller, Get, HttpCode, Inject, Post, Res, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { credentialsSchema, type User } from '@utka/shared';
import type { CookieOptions, Response } from 'express';
import { createZodDto } from 'nestjs-zod';
import { ENV, type Env } from '../env.js';
import { AuthService } from './auth.service.js';
import { AuthGuard, SESSION_COOKIE, SESSION_SECONDS, UserId } from './session.js';

class CredentialsDto extends createZodDto(credentialsSchema) {}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly cookie: CookieOptions;

  constructor(
    private readonly auth: AuthService,
    private readonly jwt: JwtService,
    @Inject(ENV) env: Env,
  ) {
    this.cookie = { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', path: '/' };
  }

  @Post('register')
  @UseGuards(ThrottlerGuard)
  async register(@Body() body: CredentialsDto, @Res({ passthrough: true }) res: Response): Promise<User> {
    return this.startSession(await this.auth.register(body), res);
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  async login(@Body() body: CredentialsDto, @Res({ passthrough: true }) res: Response): Promise<User> {
    return this.startSession(await this.auth.login(body), res);
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(SESSION_COOKIE, this.cookie);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@UserId() userId: string): Promise<User> {
    return this.auth.me(userId);
  }

  private async startSession(user: User, res: Response): Promise<User> {
    const token = await this.jwt.signAsync({ sub: user.id });
    res.cookie(SESSION_COOKIE, token, { ...this.cookie, maxAge: SESSION_SECONDS * 1000 });
    return user;
  }
}
