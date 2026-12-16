import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';

export type WalletTxType = 'CREDIT' | 'DEBIT' | 'REFUND' | 'PROMO_BONUS';

export interface WalletTransactionRecord {
  id: string;
  walletId: string;
  userId: string;
  type: WalletTxType;
  amountPaise: number;
  balanceAfterPaise: number;
  referenceType: string;
  referenceId: string | null;
  idempotencyKey: string;
  description: string;
  isSandbox: boolean;
  createdAtIso: string;
}

export interface WalletRecord {
  id: string;
  userId: string;
  currency: 'INR';
  balancePaise: number;
  heldPaise: number;
  updatedAtIso: string;
}

@Injectable()
export class WalletService {
  private readonly walletsByUser = new Map<string, WalletRecord>();
  private readonly txByUser = new Map<string, WalletTransactionRecord[]>();
  private readonly txByIdem = new Map<string, WalletTransactionRecord>();

  constructor(private readonly prisma: PrismaService) {}

  getOrCreateWallet(userId: string): WalletRecord {
    const existing = this.walletsByUser.get(userId);
    if (existing) {
      return existing;
    }
    const created: WalletRecord = {
      id: `wal_${randomUUID()}`,
      userId,
      currency: 'INR',
      balancePaise: 0,
      heldPaise: 0,
      updatedAtIso: new Date().toISOString(),
    };
    this.walletsByUser.set(userId, created);
    this.txByUser.set(userId, []);
    return created;
  }

  async applyLedgerEntry(input: {
    userId: string;
    type: WalletTxType;
    amountPaise: number;
    referenceType: string;
    referenceId?: string;
    idempotencyKey: string;
    description: string;
    isSandbox?: boolean;
  }): Promise<{
    wallet: WalletRecord;
    transaction: WalletTransactionRecord;
    deduplicated: boolean;
  }> {
    const existingTx = this.txByIdem.get(input.idempotencyKey);
    const wallet = this.getOrCreateWallet(input.userId);
    if (existingTx) {
      return { wallet, transaction: existingTx, deduplicated: true };
    }

    if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) {
      throw new BadRequestException('Wallet transaction amount must be a positive integer (paise)');
    }

    let nextBalance = wallet.balancePaise;
    if (input.type === 'DEBIT') {
      if (wallet.balancePaise < input.amountPaise) {
        throw new BadRequestException({
          code: 'INSUFFICIENT_WALLET_BALANCE',
          message: 'Insufficient wallet balance for debit operation',
          details: { availablePaise: wallet.balancePaise, requiredPaise: input.amountPaise },
        });
      }
      nextBalance -= input.amountPaise;
    } else {
      nextBalance += input.amountPaise;
    }

    const nowIso = new Date().toISOString();
    wallet.balancePaise = nextBalance;
    wallet.updatedAtIso = nowIso;

    const tx: WalletTransactionRecord = {
      id: `wtx_${randomUUID()}`,
      walletId: wallet.id,
      userId: input.userId,
      type: input.type,
      amountPaise: input.amountPaise,
      balanceAfterPaise: nextBalance,
      referenceType: input.referenceType,
      referenceId: input.referenceId ?? null,
      idempotencyKey: input.idempotencyKey,
      description: input.description,
      isSandbox: input.isSandbox ?? true,
      createdAtIso: nowIso,
    };

    if (this.prisma.isConnected()) {
      await this.prisma.$transaction(async (prismaTx) => {
        const dbWallet = await prismaTx.wallet.upsert({
          where: { userId: input.userId },
          create: { id: wallet.id, userId: input.userId, balancePaise: nextBalance },
          update: { balancePaise: nextBalance },
        });
        await prismaTx.walletTransaction.create({
          data: {
            id: tx.id,
            walletId: dbWallet.id,
            type: tx.type,
            amountPaise: tx.amountPaise,
            balanceAfterPaise: tx.balanceAfterPaise,
            referenceType: tx.referenceType,
            referenceId: tx.referenceId,
            idempotencyKey: tx.idempotencyKey,
            description: tx.description,
          },
        });
      });
    }

    const list = this.txByUser.get(input.userId) ?? [];
    list.unshift(tx);
    this.txByUser.set(input.userId, list);
    this.txByIdem.set(input.idempotencyKey, tx);

    return { wallet, transaction: tx, deduplicated: false };
  }

  topUp(userId: string, input: { amountPaise: number; provider: string; idempotencyKey: string }) {
    return this.applyLedgerEntry({
      userId,
      type: 'CREDIT',
      amountPaise: input.amountPaise,
      referenceType: `TOPUP_${input.provider}`,
      idempotencyKey: input.idempotencyKey,
      description: `Sandbox wallet top-up via ${input.provider}`,
      isSandbox: true,
    });
  }

  listTransactions(userId: string): WalletTransactionRecord[] {
    this.getOrCreateWallet(userId);
    return [...(this.txByUser.get(userId) ?? [])];
  }
}
