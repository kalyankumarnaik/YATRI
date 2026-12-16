import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PaymentMethod, PaymentStatus, UserRole } from '@yatri/types';
import { PrismaService } from '../../common/prisma.service';
import { RidesService } from '../rides/rides.service';
import { WalletService } from '../wallet/wallet.service';

export interface PaymentRecord {
  id: string;
  rideId: string;
  userId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountPaise: number;
  refundedPaise: number;
  currency: 'INR';
  providerOrderId: string | null;
  providerPaymentId: string | null;
  idempotencyKey: string;
  isSandbox: boolean;
  webhookVerifiedAtIso: string | null;
  createdAtIso: string;
}

export function getWebhookSecret(): string {
  return process.env.RAZORPAY_WEBHOOK_SECRET ?? 'yatri-sandbox-webhook-secret';
}

export function signSandboxWebhookPayload(payloadJson: string): string {
  return createHmac('sha256', getWebhookSecret()).update(payloadJson).digest('hex');
}

@Injectable()
export class PaymentsService {
  private readonly payments = new Map<string, PaymentRecord>();
  private readonly paymentByIdem = new Map<string, PaymentRecord>();
  private readonly paymentByOrderId = new Map<string, PaymentRecord>();
  private readonly processedWebhookEventIds = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly ridesService: RidesService,
    private readonly walletService: WalletService,
  ) {}

  async createOrder(
    userId: string,
    input: { rideId: string; method: PaymentMethod; idempotencyKey: string },
  ): Promise<PaymentRecord> {
    const existing = this.paymentByIdem.get(input.idempotencyKey);
    if (existing) {
      return existing;
    }

    const ride = this.ridesService.getRideOrThrow(input.rideId, userId, UserRole.PASSENGER);
    const amountPaise = ride.finalFarePaise ?? ride.lockedFarePaise;
    const isSandbox = process.env.YATRI_ENABLE_LIVE_PAYMENTS !== 'true';
    const paymentId = `pay_${randomUUID()}`;
    const orderId =
      input.method === PaymentMethod.RAZORPAY || input.method === PaymentMethod.UPI
        ? `order_sbx_${paymentId.slice(-10)}`
        : null;

    let initialStatus: PaymentStatus = PaymentStatus.PENDING;
    let providerPaymentId: string | null = null;

    if (input.method === PaymentMethod.WALLET) {
      await this.walletService.applyLedgerEntry({
        userId,
        type: 'DEBIT',
        amountPaise,
        referenceType: 'RIDE_PAYMENT',
        referenceId: ride.id,
        idempotencyKey: `wdebit_${input.idempotencyKey}`,
        description: `Ride fare debit (${ride.category})`,
        isSandbox,
      });
      initialStatus = PaymentStatus.CAPTURED;
      providerPaymentId = `wal_pay_${paymentId.slice(-8)}`;
    } else if (input.method === PaymentMethod.CASH) {
      initialStatus = PaymentStatus.AUTHORIZED;
    }

    const record: PaymentRecord = {
      id: paymentId,
      rideId: ride.id,
      userId,
      method: input.method,
      status: initialStatus,
      amountPaise,
      refundedPaise: 0,
      currency: 'INR',
      providerOrderId: orderId,
      providerPaymentId,
      idempotencyKey: input.idempotencyKey,
      isSandbox,
      webhookVerifiedAtIso: null,
      createdAtIso: new Date().toISOString(),
    };

    if (this.prisma.isConnected()) {
      await this.prisma.payment.create({
        data: {
          id: record.id,
          rideId: record.rideId,
          userId: record.userId,
          method: record.method,
          status: record.status,
          amountPaise: record.amountPaise,
          providerOrderId: record.providerOrderId,
          providerPaymentId: record.providerPaymentId,
          idempotencyKey: record.idempotencyKey,
          isSandbox: record.isSandbox,
        },
      });
    }

    this.payments.set(record.id, record);
    this.paymentByIdem.set(record.idempotencyKey, record);
    if (record.providerOrderId) {
      this.paymentByOrderId.set(record.providerOrderId, record);
    }
    return record;
  }

  capturePayment(paymentId: string, callerId: string, callerRole: UserRole): PaymentRecord {
    const payment = this.getPaymentOrThrow(paymentId, callerId, callerRole);
    if (payment.status === PaymentStatus.CAPTURED) {
      return payment;
    }
    if (payment.status !== PaymentStatus.PENDING && payment.status !== PaymentStatus.AUTHORIZED) {
      throw new BadRequestException(`Cannot capture payment in status ${payment.status}`);
    }
    payment.status = PaymentStatus.CAPTURED;
    payment.providerPaymentId = payment.providerPaymentId ?? `sbx_cap_${payment.id.slice(-8)}`;
    return payment;
  }

  handleWebhook(
    payload: {
      eventId: string;
      event: 'payment.captured' | 'payment.failed';
      orderId: string;
      providerPaymentId: string;
    },
    signatureHeader: string | undefined,
  ): { accepted: boolean; deduplicated: boolean; paymentStatus: PaymentStatus | null } {
    if (!signatureHeader) {
      throw new BadRequestException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Missing webhook signature header',
      });
    }

    const expected = signSandboxWebhookPayload(JSON.stringify(payload));
    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(signatureHeader.trim(), 'utf8');
    if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
      throw new BadRequestException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Webhook HMAC-SHA256 verification failed',
      });
    }

    if (this.processedWebhookEventIds.has(payload.eventId)) {
      const existing = this.paymentByOrderId.get(payload.orderId);
      return {
        accepted: true,
        deduplicated: true,
        paymentStatus: existing?.status ?? null,
      };
    }

    const payment = this.paymentByOrderId.get(payload.orderId);
    if (!payment) {
      throw new NotFoundException(`No payment order matching ${payload.orderId}`);
    }

    this.processedWebhookEventIds.add(payload.eventId);
    payment.providerPaymentId = payload.providerPaymentId;
    payment.webhookVerifiedAtIso = new Date().toISOString();
    payment.status =
      payload.event === 'payment.captured' ? PaymentStatus.CAPTURED : PaymentStatus.FAILED;

    return {
      accepted: true,
      deduplicated: false,
      paymentStatus: payment.status,
    };
  }

  getPaymentOrThrow(paymentId: string, callerId?: string, callerRole?: UserRole): PaymentRecord {
    const payment = this.payments.get(paymentId);
    if (!payment) {
      throw new NotFoundException('Payment record not found');
    }
    if (
      callerId &&
      callerRole &&
      callerRole !== UserRole.ADMIN &&
      callerRole !== UserRole.SUPPORT_AGENT &&
      payment.userId !== callerId
    ) {
      throw new ForbiddenException('Access denied for payment record');
    }
    return payment;
  }

  listPayments(callerId: string, callerRole: UserRole): PaymentRecord[] {
    const all = [...this.payments.values()];
    if (callerRole === UserRole.ADMIN || callerRole === UserRole.SUPPORT_AGENT) {
      return all;
    }
    return all.filter((p) => p.userId === callerId);
  }
}
