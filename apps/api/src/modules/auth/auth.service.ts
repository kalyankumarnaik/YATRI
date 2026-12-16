import {
  BadRequestException,
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import type { UserRole } from '@yatri/types';
import { generateNumericOtp } from '@yatri/utils';
import { AuthRepository } from './auth.repository';
import type { JwtAccessPayload, JwtRefreshPayload, StoredUserRecord } from './auth.types';
import { getAccessSecret, getRefreshSecret } from './jwt.strategy';
import { hashPassword, hashToken, verifyPassword } from './password.util';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    phone: string;
    fullName: string;
    role: UserRole;
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
  };
  devOtpPreview?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly jwtService: JwtService,
  ) {}

  private sanitizeUser(user: StoredUserRecord) {
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      role: user.roleCode,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
    };
  }

  private async issueSessionTokens(
    user: StoredUserRecord,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const sessionId = `ses_${randomUUID()}`;
    const tokenFamily = `fam_${randomUUID()}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const refreshPayload: JwtRefreshPayload = {
      sub: user.id,
      sessionId,
      tokenFamily,
      jti: randomUUID(),
      type: 'refresh',
    };

    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: getRefreshSecret(),
      expiresIn: '7d',
    });

    await this.authRepo.createSession({
      id: sessionId,
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      tokenFamily,
      userAgent: meta?.userAgent,
      ipAddress: meta?.ipAddress,
      expiresAt,
    });

    const accessPayload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      role: user.roleCode,
      sessionId,
      type: 'access',
    };

    const accessToken = await this.jwtService.signAsync(accessPayload, {
      secret: getAccessSecret(),
      expiresIn: '15m',
    });

    return { accessToken, refreshToken };
  }

  async register(
    input: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      role?: UserRole;
    },
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthResponse> {
    if (await this.authRepo.findUserByEmail(input.email)) {
      throw new ConflictException('Email is already registered');
    }
    if (await this.authRepo.findUserByPhone(input.phone)) {
      throw new ConflictException('Phone number is already registered');
    }

    const user = await this.authRepo.createUser({
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      passwordHash: hashPassword(input.password),
      roleCode: input.role ?? 'PASSENGER',
    });

    const otp = generateNumericOtp(6);
    await this.authRepo.createOtp({
      userId: user.id,
      target: user.phone,
      channel: 'PHONE',
      codeHash: hashToken(otp),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const tokens = await this.issueSessionTokens(user, meta);
    return {
      ...tokens,
      user: this.sanitizeUser(user),
      ...(process.env.NODE_ENV !== 'production' ? { devOtpPreview: otp } : {}),
    };
  }

  async login(
    input: { email?: string; phone?: string; password: string },
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthResponse> {
    const user = input.email
      ? await this.authRepo.findUserByEmail(input.email)
      : input.phone
        ? await this.authRepo.findUserByPhone(input.phone)
        : null;

    if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.issueSessionTokens(user, meta);
    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    let payload: JwtRefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtRefreshPayload>(refreshToken, {
        secret: getRefreshSecret(),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    const session = await this.authRepo.findSessionById(payload.sessionId);
    if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Session expired or revoked');
    }

    const incomingHash = hashToken(refreshToken);
    if (incomingHash !== session.refreshTokenHash) {
      // Refresh token reuse detected -> revoke entire token family
      await this.authRepo.revokeTokenFamily(session.tokenFamily, 'REFRESH_TOKEN_REUSE_DETECTED');
      throw new UnauthorizedException('Refresh token reuse detected; session family revoked');
    }

    const user = await this.authRepo.findUserById(session.userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account inactive');
    }

    const nextRefreshPayload: JwtRefreshPayload = {
      sub: user.id,
      sessionId: session.id,
      tokenFamily: session.tokenFamily,
      jti: randomUUID(),
      type: 'refresh',
    };
    const nextRefreshToken = await this.jwtService.signAsync(nextRefreshPayload, {
      secret: getRefreshSecret(),
      expiresIn: '7d',
    });

    await this.authRepo.rotateSessionToken(
      session.id,
      hashToken(nextRefreshToken),
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    );

    const nextAccessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: user.roleCode,
        sessionId: session.id,
        type: 'access',
      } satisfies JwtAccessPayload,
      {
        secret: getAccessSecret(),
        expiresIn: '15m',
      },
    );

    return { accessToken: nextAccessToken, refreshToken: nextRefreshToken };
  }

  async logout(sessionId: string): Promise<{ loggedOut: true }> {
    await this.authRepo.revokeSession(sessionId, 'USER_LOGOUT');
    return { loggedOut: true };
  }

  async logoutAll(userId: string): Promise<{ revokedAll: true }> {
    await this.authRepo.revokeAllUserSessions(userId, 'USER_LOGOUT_ALL');
    return { revokedAll: true };
  }

  async getProfile(userId: string) {
    const user = await this.authRepo.findUserById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return this.sanitizeUser(user);
  }

  async requestOtp(target: string, channel: 'EMAIL' | 'PHONE') {
    const otp = generateNumericOtp(6);
    const user =
      channel === 'EMAIL'
        ? await this.authRepo.findUserByEmail(target.toLowerCase())
        : await this.authRepo.findUserByPhone(target);

    await this.authRepo.createOtp({
      userId: user?.id,
      target,
      channel,
      codeHash: hashToken(otp),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    return {
      sent: true,
      channel,
      ...(process.env.NODE_ENV !== 'production' ? { devOtpPreview: otp } : {}),
    };
  }

  async verifyOtp(target: string, channel: 'EMAIL' | 'PHONE', otp: string) {
    const record = await this.authRepo.findLatestOtp(target, channel);
    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('OTP expired or not found');
    }
    if (record.attempts >= 5) {
      throw new BadRequestException('Maximum OTP verification attempts exceeded');
    }
    if (hashToken(otp) !== record.codeHash) {
      await this.authRepo.markOtpAttemptOrConsumed(record.id, false);
      throw new BadRequestException('Invalid OTP code');
    }
    await this.authRepo.markOtpAttemptOrConsumed(record.id, true);

    if (record.userId) {
      await this.authRepo.updateUser(
        record.userId,
        channel === 'EMAIL' ? { isEmailVerified: true } : { isPhoneVerified: true },
      );
    }
    return { verified: true, channel };
  }

  async forgotPassword(email: string) {
    const user = await this.authRepo.findUserByEmail(email.toLowerCase());
    if (!user) {
      return {
        requested: true,
        message: 'If an account matches that email, reset instructions have been queued.',
      };
    }
    const resetToken = await this.jwtService.signAsync(
      { sub: user.id, type: 'password_reset' },
      { secret: getAccessSecret(), expiresIn: '20m' },
    );
    return {
      requested: true,
      message: 'If an account matches that email, reset instructions have been queued.',
      ...(process.env.NODE_ENV !== 'production' ? { devResetTokenPreview: resetToken } : {}),
    };
  }

  async resetPassword(token: string, newPassword: string) {
    let payload: { sub: string; type: string };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string; type: string }>(token, {
        secret: getAccessSecret(),
      });
    } catch {
      throw new BadRequestException('Invalid or expired password reset token');
    }
    if (payload.type !== 'password_reset') {
      throw new BadRequestException('Invalid reset token type');
    }
    await this.authRepo.updateUser(payload.sub, {
      passwordHash: hashPassword(newPassword),
    });
    await this.authRepo.revokeAllUserSessions(payload.sub, 'PASSWORD_RESET');
    return { reset: true };
  }

  async googleOAuthExchange(idToken: string) {
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new ServiceUnavailableException(
        'Google OAuth is optional and not configured in this environment',
      );
    }
    if (!idToken || idToken.length < 16) {
      throw new BadRequestException('Invalid Google ID token');
    }
    throw new ServiceUnavailableException(
      'Live Google token introspection requires configured Google OAuth credentials',
    );
  }
}
