import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { UserRole } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';
import type { StoredOtpRecord, StoredSessionRecord, StoredUserRecord } from './auth.types';

@Injectable()
export class AuthRepository {
  private readonly memUsers = new Map<string, StoredUserRecord>();
  private readonly memSessions = new Map<string, StoredSessionRecord>();
  private readonly memOtps = new Map<string, StoredOtpRecord>();

  constructor(private readonly prisma: PrismaService) {}

  private useMemory(): boolean {
    return !this.prisma.isConnected();
  }

  async findUserByEmail(email: string): Promise<StoredUserRecord | null> {
    if (!this.useMemory()) {
      const u = await this.prisma.user.findUnique({ where: { email } });
      return u ? { ...u, roleCode: u.roleCode as UserRole } : null;
    }
    for (const user of this.memUsers.values()) {
      if (user.email === email) return user;
    }
    return null;
  }

  async findUserByPhone(phone: string): Promise<StoredUserRecord | null> {
    if (!this.useMemory()) {
      const u = await this.prisma.user.findUnique({ where: { phone } });
      return u ? { ...u, roleCode: u.roleCode as UserRole } : null;
    }
    for (const user of this.memUsers.values()) {
      if (user.phone === phone) return user;
    }
    return null;
  }

  async findUserById(id: string): Promise<StoredUserRecord | null> {
    if (!this.useMemory()) {
      const u = await this.prisma.user.findUnique({ where: { id } });
      return u ? { ...u, roleCode: u.roleCode as UserRole } : null;
    }
    return this.memUsers.get(id) ?? null;
  }

  async createUser(input: {
    email: string;
    phone: string;
    fullName: string;
    passwordHash: string;
    roleCode: UserRole;
    googleSubjectId?: string;
  }): Promise<StoredUserRecord> {
    if (!this.useMemory()) {
      const created = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: input.email,
            phone: input.phone,
            fullName: input.fullName,
            passwordHash: input.passwordHash,
            roleCode: input.roleCode,
            googleSubjectId: input.googleSubjectId,
          },
        });
        await tx.wallet.create({ data: { userId: user.id, balancePaise: 0 } });
        await tx.rewardAccount.create({ data: { userId: user.id, pointsBalance: 0 } });
        return user;
      });
      return { ...created, roleCode: created.roleCode as UserRole };
    }

    const user: StoredUserRecord = {
      id: `usr_${randomUUID()}`,
      email: input.email,
      phone: input.phone,
      fullName: input.fullName,
      passwordHash: input.passwordHash,
      roleCode: input.roleCode,
      isEmailVerified: false,
      isPhoneVerified: false,
      isActive: true,
      preferredLang: 'en',
      googleSubjectId: input.googleSubjectId ?? null,
    };
    this.memUsers.set(user.id, user);
    return user;
  }

  async updateUser(
    id: string,
    patch: Partial<Pick<StoredUserRecord, 'passwordHash' | 'isEmailVerified' | 'isPhoneVerified'>>,
  ): Promise<void> {
    if (!this.useMemory()) {
      await this.prisma.user.update({ where: { id }, data: patch });
      return;
    }
    const existing = this.memUsers.get(id);
    if (existing) {
      this.memUsers.set(id, { ...existing, ...patch });
    }
  }

  async createSession(input: {
    id: string;
    userId: string;
    refreshTokenHash: string;
    tokenFamily: string;
    userAgent?: string;
    ipAddress?: string;
    expiresAt: Date;
  }): Promise<StoredSessionRecord> {
    if (!this.useMemory()) {
      return this.prisma.session.create({ data: input });
    }
    const rec: StoredSessionRecord = {
      ...input,
      revokedAt: null,
      revokedReason: null,
    };
    this.memSessions.set(rec.id, rec);
    return rec;
  }

  async findSessionById(id: string): Promise<StoredSessionRecord | null> {
    if (!this.useMemory()) {
      return this.prisma.session.findUnique({ where: { id } });
    }
    return this.memSessions.get(id) ?? null;
  }

  async rotateSessionToken(
    sessionId: string,
    newRefreshTokenHash: string,
    newExpiresAt: Date,
  ): Promise<void> {
    if (!this.useMemory()) {
      await this.prisma.session.update({
        where: { id: sessionId },
        data: { refreshTokenHash: newRefreshTokenHash, expiresAt: newExpiresAt },
      });
      return;
    }
    const existing = this.memSessions.get(sessionId);
    if (existing) {
      this.memSessions.set(sessionId, {
        ...existing,
        refreshTokenHash: newRefreshTokenHash,
        expiresAt: newExpiresAt,
      });
    }
  }

  async revokeSession(sessionId: string, reason: string): Promise<void> {
    if (!this.useMemory()) {
      await this.prisma.session.update({
        where: { id: sessionId },
        data: { revokedAt: new Date(), revokedReason: reason },
      });
      return;
    }
    const existing = this.memSessions.get(sessionId);
    if (existing) {
      this.memSessions.set(sessionId, {
        ...existing,
        revokedAt: new Date(),
        revokedReason: reason,
      });
    }
  }

  async revokeTokenFamily(tokenFamily: string, reason: string): Promise<void> {
    if (!this.useMemory()) {
      await this.prisma.session.updateMany({
        where: { tokenFamily, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: reason },
      });
      return;
    }
    for (const [id, session] of this.memSessions.entries()) {
      if (session.tokenFamily === tokenFamily && !session.revokedAt) {
        this.memSessions.set(id, { ...session, revokedAt: new Date(), revokedReason: reason });
      }
    }
  }

  async revokeAllUserSessions(userId: string, reason: string): Promise<void> {
    if (!this.useMemory()) {
      await this.prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: reason },
      });
      return;
    }
    for (const [id, session] of this.memSessions.entries()) {
      if (session.userId === userId && !session.revokedAt) {
        this.memSessions.set(id, { ...session, revokedAt: new Date(), revokedReason: reason });
      }
    }
  }

  async createOtp(input: {
    userId?: string;
    target: string;
    channel: 'EMAIL' | 'PHONE';
    codeHash: string;
    expiresAt: Date;
  }): Promise<StoredOtpRecord> {
    if (!this.useMemory()) {
      const rec = await this.prisma.otpRecord.create({ data: input });
      return { ...rec, channel: rec.channel as 'EMAIL' | 'PHONE' };
    }
    const rec: StoredOtpRecord = {
      id: `otp_${randomUUID()}`,
      userId: input.userId ?? null,
      target: input.target,
      channel: input.channel,
      codeHash: input.codeHash,
      attempts: 0,
      consumedAt: null,
      expiresAt: input.expiresAt,
    };
    this.memOtps.set(rec.id, rec);
    return rec;
  }

  async findLatestOtp(target: string, channel: 'EMAIL' | 'PHONE'): Promise<StoredOtpRecord | null> {
    if (!this.useMemory()) {
      const rec = await this.prisma.otpRecord.findFirst({
        where: { target, channel, consumedAt: null },
        orderBy: { createdAt: 'desc' },
      });
      return rec ? { ...rec, channel: rec.channel as 'EMAIL' | 'PHONE' } : null;
    }
    const matches = [...this.memOtps.values()].filter(
      (o) => o.target === target && o.channel === channel && !o.consumedAt,
    );
    return matches.at(-1) ?? null;
  }

  async markOtpAttemptOrConsumed(id: string, consumed: boolean): Promise<void> {
    if (!this.useMemory()) {
      await this.prisma.otpRecord.update({
        where: { id },
        data: consumed ? { consumedAt: new Date() } : { attempts: { increment: 1 } },
      });
      return;
    }
    const rec = this.memOtps.get(id);
    if (rec) {
      this.memOtps.set(id, {
        ...rec,
        attempts: rec.attempts + (consumed ? 0 : 1),
        consumedAt: consumed ? new Date() : rec.consumedAt,
      });
    }
  }

  async listUsers(): Promise<Omit<StoredUserRecord, 'passwordHash'>[]> {
    if (!this.useMemory()) {
      const users = await this.prisma.user.findMany({ take: 200 });
      return users.map(({ passwordHash: _p, ...u }) => ({
        ...u,
        roleCode: u.roleCode as UserRole,
      }));
    }
    return [...this.memUsers.values()].map(({ passwordHash: _p, ...rest }) => rest);
  }

  async setUserActiveStatus(
    userId: string,
    isActive: boolean,
  ): Promise<Omit<StoredUserRecord, 'passwordHash'> | null> {
    if (!this.useMemory()) {
      const u = await this.prisma.user.update({
        where: { id: userId },
        data: { isActive },
      });
      const { passwordHash: _p, ...rest } = u;
      return { ...rest, roleCode: u.roleCode as UserRole };
    }
    const existing = this.memUsers.get(userId);
    if (!existing) return null;
    const updated = { ...existing, isActive };
    this.memUsers.set(userId, updated);
    const { passwordHash: _p, ...rest } = updated;
    return rest;
  }
}
