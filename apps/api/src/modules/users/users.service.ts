import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { AuthRepository } from '../auth/auth.repository';

export interface UserProfileRecord {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  preferredLang: string;
  avatarUrl?: string | null;
  deletedAt?: string | null;
}

@Injectable()
export class UsersService {
  private readonly memProfiles = new Map<string, Partial<UserProfileRecord>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly authRepo: AuthRepository,
  ) {}

  async getMe(userId: string) {
    const user = await this.authRepo.findUserById(userId);
    if (!user) throw new NotFoundException('User not found');
    const extra = this.memProfiles.get(userId);
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: extra?.fullName ?? user.fullName,
      role: user.roleCode,
      preferredLang: extra?.preferredLang ?? user.preferredLang,
      avatarUrl: extra?.avatarUrl ?? null,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
    };
  }

  async updateMe(
    userId: string,
    patch: { fullName?: string; preferredLang?: string; avatarUrl?: string },
  ) {
    if (this.prisma.isConnected()) {
      const updated = await this.prisma.user.update({
        where: { id: userId },
        data: patch,
      });
      return {
        id: updated.id,
        fullName: updated.fullName,
        preferredLang: updated.preferredLang,
        avatarUrl: updated.avatarUrl,
      };
    }

    const existing = this.memProfiles.get(userId) ?? {};
    const merged = { ...existing, ...patch };
    this.memProfiles.set(userId, merged);
    return this.getMe(userId);
  }

  async exportMyData(userId: string) {
    const profile = await this.getMe(userId);
    return {
      exportedAtIso: new Date().toISOString(),
      retentionPolicy: 'DPDP-compliant user portability export',
      account: profile,
    };
  }

  async deleteMyAccount(userId: string) {
    if (this.prisma.isConnected()) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { isActive: false, deletedAt: new Date() },
      });
    }
    await this.authRepo.revokeAllUserSessions(userId, 'ACCOUNT_DELETED');
    return { deleted: true, userId };
  }
}
