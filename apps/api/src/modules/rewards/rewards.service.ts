import { createHash, randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { addSecondsIso } from '@yatri/utils';
import { PrismaService } from '../../common/prisma.service';
import { WalletService } from '../wallet/wallet.service';

export interface RewardTransactionRecord {
  id: string;
  userId: string;
  deltaPoints: number;
  balanceAfterPoints: number;
  source:
    'RIDE_COMPLETED' | 'GREEN_EV_BONUS' | 'REFERRAL_BONUS' | 'MILESTONE' | 'REDEMPTION' | 'EXPIRED';
  description: string;
  dedupKey: string;
  expiresAtIso: string | null;
  createdAtIso: string;
}

export interface RewardAccountRecord {
  userId: string;
  pointsBalance: number;
  lifetimeEarnedPoints: number;
  tier: 'GREEN_EXPLORER' | 'ECO_COMMUTER' | 'SUSTAINABILITY_CHAMPION';
  badges: string[];
}

export interface ReferralRecord {
  id: string;
  referrerUserId: string;
  refereeUserId: string;
  referralCode: string;
  deviceFingerprintHash: string | null;
  bonusPoints: number;
  createdAtIso: string;
}

export const POINTS_TO_PAISE_RATE = 25; // 1 reward point = ₹0.25 = 25 paise

@Injectable()
export class RewardsService {
  private readonly accounts = new Map<string, RewardAccountRecord>();
  private readonly ledgerByUser = new Map<string, RewardTransactionRecord[]>();
  private readonly dedupKeys = new Set<string>();
  private readonly codeToOwner = new Map<string, string>();
  private readonly ownerToCode = new Map<string, string>();
  private readonly ownerFingerprintHashes = new Map<string, string>();
  private readonly claimedReferees = new Set<string>();
  private readonly referralsByUser = new Map<string, ReferralRecord[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
  ) {}

  getOrCreateAccount(userId: string): RewardAccountRecord {
    const existing = this.accounts.get(userId);
    if (existing) {
      return existing;
    }
    const created: RewardAccountRecord = {
      userId,
      pointsBalance: 0,
      lifetimeEarnedPoints: 0,
      tier: 'GREEN_EXPLORER',
      badges: ['YATRI Welcome'],
    };
    this.accounts.set(userId, created);
    this.ledgerByUser.set(userId, []);
    return created;
  }

  getOrCreateReferralCode(userId: string, deviceFingerprint?: string): string {
    const existing = this.ownerToCode.get(userId);
    if (deviceFingerprint) {
      this.ownerFingerprintHashes.set(
        userId,
        createHash('sha256').update(deviceFingerprint).digest('hex'),
      );
    }
    if (existing) {
      return existing;
    }
    const suffix = createHash('sha256').update(userId).digest('hex').slice(0, 6).toUpperCase();
    const code = `YATRI-${suffix}`;
    this.ownerToCode.set(userId, code);
    this.codeToOwner.set(code, userId);
    return code;
  }

  private refreshTierAndBadges(acc: RewardAccountRecord): void {
    if (acc.lifetimeEarnedPoints >= 1000) {
      acc.tier = 'SUSTAINABILITY_CHAMPION';
      if (!acc.badges.includes('Sustainability Champion')) {
        acc.badges.push('Sustainability Champion');
      }
    } else if (acc.lifetimeEarnedPoints >= 250) {
      acc.tier = 'ECO_COMMUTER';
      if (!acc.badges.includes('Eco Commuter')) {
        acc.badges.push('Eco Commuter');
      }
    }
  }

  creditPoints(input: {
    userId: string;
    points: number;
    source: Exclude<RewardTransactionRecord['source'], 'REDEMPTION' | 'EXPIRED'>;
    description: string;
    dedupKey: string;
  }): {
    account: RewardAccountRecord;
    transaction: RewardTransactionRecord | null;
    deduplicated: boolean;
  } {
    const account = this.getOrCreateAccount(input.userId);
    if (this.dedupKeys.has(input.dedupKey)) {
      return { account, transaction: null, deduplicated: true };
    }
    if (!Number.isInteger(input.points) || input.points <= 0) {
      throw new BadRequestException('Reward points must be a positive integer');
    }

    const now = new Date();
    const nowIso = now.toISOString();
    account.pointsBalance += input.points;
    account.lifetimeEarnedPoints += input.points;
    if (input.source === 'GREEN_EV_BONUS' && !account.badges.includes('Zero-Emission Rider')) {
      account.badges.push('Zero-Emission Rider');
    }
    this.refreshTierAndBadges(account);

    const tx: RewardTransactionRecord = {
      id: `rtx_${randomUUID()}`,
      userId: input.userId,
      deltaPoints: input.points,
      balanceAfterPoints: account.pointsBalance,
      source: input.source,
      description: input.description,
      dedupKey: input.dedupKey,
      expiresAtIso: addSecondsIso(now, 365 * 86_400),
      createdAtIso: nowIso,
    };

    const list = this.ledgerByUser.get(input.userId) ?? [];
    list.unshift(tx);
    this.ledgerByUser.set(input.userId, list);
    this.dedupKeys.add(input.dedupKey);
    return { account, transaction: tx, deduplicated: false };
  }

  async redeemPointsToWallet(userId: string, points: number) {
    const account = this.getOrCreateAccount(userId);
    if (!Number.isInteger(points) || points < 40) {
      throw new BadRequestException('Minimum redemption is 40 points');
    }
    if (account.pointsBalance < points) {
      throw new BadRequestException({
        code: 'INSUFFICIENT_REWARD_POINTS',
        message: 'Requested redemption exceeds available reward points balance',
      });
    }

    const promoPaise = points * POINTS_TO_PAISE_RATE;
    account.pointsBalance -= points;
    const nowIso = new Date().toISOString();

    const tx: RewardTransactionRecord = {
      id: `rtx_${randomUUID()}`,
      userId,
      deltaPoints: -points,
      balanceAfterPoints: account.pointsBalance,
      source: 'REDEMPTION',
      description: `Redeemed ${points} points into wallet promotional credit`,
      dedupKey: `redeem_${userId}_${Date.now()}_${randomUUID().slice(0, 8)}`,
      expiresAtIso: null,
      createdAtIso: nowIso,
    };

    const list = this.ledgerByUser.get(userId) ?? [];
    list.unshift(tx);
    this.ledgerByUser.set(userId, list);

    const walletRes = await this.walletService.applyLedgerEntry({
      userId,
      type: 'PROMO_BONUS',
      amountPaise: promoPaise,
      referenceType: 'REWARD_REDEMPTION',
      referenceId: tx.id,
      idempotencyKey: `wpromo_${tx.id}`,
      description: `YATRI Rewards redemption (${points} pts)`,
      isSandbox: true,
    });

    return {
      account,
      redemptionTransaction: tx,
      creditedPaise: promoPaise,
      walletBalancePaise: walletRes.wallet.balancePaise,
    };
  }

  claimReferral(
    refereeUserId: string,
    input: { referralCode: string; deviceFingerprint?: string },
  ) {
    const code = input.referralCode.trim().toUpperCase();
    const referrerUserId = this.codeToOwner.get(code);
    if (!referrerUserId) {
      throw new BadRequestException('Invalid referral code');
    }

    if (referrerUserId === refereeUserId) {
      throw new BadRequestException({
        code: 'SELF_REFERRAL_BLOCKED',
        message: 'Self-referral claims are not permitted',
      });
    }

    if (this.claimedReferees.has(refereeUserId)) {
      throw new ConflictException({
        code: 'REFERRAL_ALREADY_CLAIMED',
        message: 'User has already claimed a referral reward',
      });
    }

    const fpHash = input.deviceFingerprint
      ? createHash('sha256').update(input.deviceFingerprint).digest('hex')
      : null;

    if (fpHash && this.ownerFingerprintHashes.get(referrerUserId) === fpHash) {
      throw new BadRequestException({
        code: 'REFERRAL_ABUSE_DETECTED',
        message: 'Referral blocked: device fingerprint matches referrer account',
      });
    }

    this.claimedReferees.add(refereeUserId);

    const bonusPoints = 100;
    this.creditPoints({
      userId: referrerUserId,
      points: bonusPoints,
      source: 'REFERRAL_BONUS',
      description: `Referral bonus for inviting user ${refereeUserId.slice(-6)}`,
      dedupKey: `ref_referrer_${referrerUserId}_${refereeUserId}`,
    });
    this.creditPoints({
      userId: refereeUserId,
      points: 60,
      source: 'REFERRAL_BONUS',
      description: `Welcome referral bonus from code ${code}`,
      dedupKey: `ref_referee_${refereeUserId}`,
    });

    const record: ReferralRecord = {
      id: `refc_${randomUUID()}`,
      referrerUserId,
      refereeUserId,
      referralCode: code,
      deviceFingerprintHash: fpHash,
      bonusPoints,
      createdAtIso: new Date().toISOString(),
    };
    const existing = this.referralsByUser.get(referrerUserId) ?? [];
    existing.unshift(record);
    this.referralsByUser.set(referrerUserId, existing);
    return record;
  }

  getSummary(userId: string) {
    const account = this.getOrCreateAccount(userId);
    const transactions = [...(this.ledgerByUser.get(userId) ?? [])];
    const campaigns = [
      {
        id: 'cmp-ev-2x',
        title: '2x Points on YATRI EV Trips',
        status: 'ACTIVE',
        multiplier: 2,
      },
      {
        id: 'cmp-campus-streak',
        title: '5 Weekday Campus Rides (+50 Bonus Pts)',
        status: 'ACTIVE',
        bonusPoints: 50,
      },
    ];
    return {
      account,
      transactions,
      campaigns,
      conversionRatePaisePerPoint: POINTS_TO_PAISE_RATE,
      dbConnected: this.prisma.isConnected(),
    };
  }

  getReferralSummary(userId: string, deviceFingerprint?: string) {
    const code = this.getOrCreateReferralCode(userId, deviceFingerprint);
    return {
      referralCode: code,
      referralsCount: (this.referralsByUser.get(userId) ?? []).length,
      referrals: this.referralsByUser.get(userId) ?? [],
      rewardPerReferralPoints: 100,
    };
  }
}
