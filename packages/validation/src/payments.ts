import { z } from 'zod';
import { PaymentMethod, SubscriptionPlanType } from '@yatri/types';

export const walletTopupSchema = z.object({
  amountPaise: z.number().int().min(5000).max(1_000_000), // ₹50 to ₹10,000
  provider: z.enum([PaymentMethod.RAZORPAY, PaymentMethod.UPI]),
  idempotencyKey: z.string().min(8).max(80),
});

export const createPaymentOrderSchema = z.object({
  rideId: z.string().min(6),
  method: z.nativeEnum(PaymentMethod),
  idempotencyKey: z.string().min(8).max(80),
});

export const refundRequestSchema = z.object({
  paymentId: z.string().min(6),
  amountPaise: z.number().int().positive(),
  reason: z.string().trim().min(5).max(300),
});

export const subscriptionPurchaseSchema = z.object({
  planType: z.nativeEnum(SubscriptionPlanType),
  autoRenew: z.boolean().default(false),
  paymentMethod: z.nativeEnum(PaymentMethod),
  studentVerifiedEmail: z.string().trim().email().optional(),
});

export const redeemRewardsSchema = z.object({
  points: z.number().int().min(40, 'Minimum redemption is 40 points (₹10)'),
});

export const claimReferralSchema = z.object({
  referralCode: z.string().trim().min(5).max(32),
  deviceFingerprint: z.string().trim().min(4).max(120).optional(),
});
