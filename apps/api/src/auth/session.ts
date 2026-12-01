import {
  createParamDecorator,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

export const SESSION_COOKIE = 'session';
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

type SessionRequest = Request & { userId?: string };

/** Lets the request through only with a valid session cookie. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<SessionRequest>();
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== 'string') throw new UnauthorizedException('Sign in first');

    try {
      const { sub } = await this.jwt.verifyAsync<{ sub: string }>(token);
      req.userId = sub;
    } catch {
      throw new UnauthorizedException('Sign in first');
    }
    return true;
  }
}

/** Id of the signed-in user; only for routes behind AuthGuard. */
export const UserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<SessionRequest>().userId!,
);

/** Never refuses: it only notes who the visitor is when the session is valid. */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthGuard) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    await this.auth.canActivate(context).catch(() => false);
    return true;
  }
}

export const MaybeUserId = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<SessionRequest>().userId ?? null,
);
