import type { UserRole } from '@yatri/types';

export interface JwtAccessPayload {
  sub: string;
  email: string;
  role: UserRole;
  sessionId: string;
  type: 'access';
}

export interface JwtRefreshPayload {
  sub: string;
  sessionId: string;
  tokenFamily: string;
  jti: string;
  type: 'refresh';
}

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
  sessionId: string;
}

export interface StoredUserRecord {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  passwordHash: string;
  roleCode: UserRole;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isActive: boolean;
  preferredLang: string;
  googleSubjectId?: string | null;
}

export interface StoredSessionRecord {
  id: string;
  userId: string;
  refreshTokenHash: string;
  tokenFamily: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  revokedAt?: Date | null;
  revokedReason?: string | null;
  expiresAt: Date;
}

export interface StoredOtpRecord {
  id: string;
  userId?: string | null;
  target: string;
  channel: 'EMAIL' | 'PHONE';
  codeHash: string;
  attempts: number;
  consumedAt?: Date | null;
  expiresAt: Date;
}
