import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard, PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthenticatedUser, JwtAccessPayload } from './auth.types';
import { AuthRepository } from './auth.repository';

export function getAccessSecret(): string {
  return process.env.JWT_ACCESS_SECRET ?? 'yatri-dev-access-secret-minimum-32-characters';
}

export function getRefreshSecret(): string {
  return process.env.JWT_REFRESH_SECRET ?? 'yatri-dev-refresh-secret-minimum-32-characters';
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authRepo: AuthRepository) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getAccessSecret(),
    });
  }

  async validate(payload: JwtAccessPayload): Promise<AuthenticatedUser> {
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid access token type');
    }
    const session = await this.authRepo.findSessionById(payload.sessionId);
    if (!session || session.revokedAt) {
      throw new UnauthorizedException('Session has been revoked');
    }
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
      sessionId: payload.sessionId,
    };
  }
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
