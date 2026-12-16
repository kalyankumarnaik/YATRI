import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PaymentStatus, UserRole } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';
import { PaymentsService } from '../payments/payments.service';
import { WalletService } from '../wallet/wallet.service';

export interface RefundRecord {
  id: string;
  paymentId: string;
  userId: string;
  amountPaise: number;
  status: 'REQUESTED' | 'APPROVED' | 'PROCESSED' | 'REJECTED';
  reason: string;
  processedBy: string | null;
  processedAtIso: string | null;
  createdAtIso: string;
}

@Injectable()
export class RefundsService {
  private readonly refunds = new Map<string, RefundRecord>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentsService: PaymentsService,
    private readonly walletService: WalletService,
  ) {}

  async requestRefund(
    userId: string,
    callerRole: UserRole,
    input: { paymentId: string; amountPaise: number; reason: string },
  ): Promise<RefundRecord> {
    const payment = this.paymentsService.getPaymentOrThrow(input.paymentId, userId, callerRole);
    if (
      payment.status !== PaymentStatus.CAPTURED &&
      payment.status !== PaymentStatus.PARTIALLY_REFUNDED
    ) {
      throw new BadRequestException('Only CAPTURED payments are eligible for refunds');
    }

    const remainingRefundable = payment.amountPaise - payment.refundedPaise;
    if (input.amountPaise > remainingRefundable) {
      throw new BadRequestException({
        code: 'REFUND_EXCEEDS_PAYMENT',
        message: 'Requested refund exceeds remaining captured amount',
        details: { remainingRefundablePaise: remainingRefundable },
      });
    }

    const record: RefundRecord = {
      id: `ref_${randomUUID()}`,
      paymentId: payment.id,
      userId: payment.userId,
      amountPaise: input.amountPaise,
      status: 'REQUESTED',
      reason: input.reason,
      processedBy: null,
      processedAtIso: null,
      createdAtIso: new Date().toISOString(),
    };

    if (this.prisma.isConnected()) {
      await this.prisma.refund.create({
        data: {
          id: record.id,
          paymentId: record.paymentId,
          userId: record.userId,
          amountPaise: record.amountPaise,
          reason: record.reason,
        },
      });
    }

    this.refunds.set(record.id, record);
    return record;
  }

  async processRefund(refundId: string, processorId: string): Promise<RefundRecord> {
    const record = this.refunds.get(refundId);
    if (!record) {
      throw new NotFoundException('Refund request not found');
    }
    if (record.status === 'PROCESSED') {
      return record;
    }

    const payment = this.paymentsService.getPaymentOrThrow(record.paymentId);
    await this.walletService.applyLedgerEntry({
      userId: record.userId,
      type: 'REFUND',
      amountPaise: record.amountPaise,
      referenceType: 'PAYMENT_REFUND',
      referenceId: record.id,
      idempotencyKey: `refund_${record.id}`,
      description: `Refund for payment ${payment.id}: ${record.reason}`,
      isSandbox: payment.isSandbox,
    });

    payment.refundedPaise += record.amountPaise;
    payment.status =
      payment.refundedPaise >= payment.amountPaise
        ? PaymentStatus.REFUNDED
        : PaymentStatus.PARTIALLY_REFUNDED;

    record.status = 'PROCESSED';
    record.processedBy = processorId;
    record.processedAtIso = new Date().toISOString();
    return record;
  }

  listRefunds(callerId: string, callerRole: UserRole): RefundRecord[] {
    const all = [...this.refunds.values()];
    if (callerRole === UserRole.ADMIN || callerRole === UserRole.SUPPORT_AGENT) {
      return all;
    }
    return all.filter((r) => r.userId === callerId);
  }
}
