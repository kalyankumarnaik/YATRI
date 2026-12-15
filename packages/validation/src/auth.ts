import { z } from 'zod';
import { UserRole } from '@yatri/types';

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/\d/, 'Password must contain a number');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: phoneSchema,
  password: passwordSchema,
  role: z
    .enum([UserRole.PASSENGER, UserRole.DRIVER, UserRole.FLEET_MANAGER])
    .default(UserRole.PASSENGER),
  referralCode: z.string().trim().min(4).max(20).optional(),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms and privacy policy' }),
  }),
});

export const loginSchema = z
  .object({
    email: z.string().trim().email().toLowerCase().optional(),
    phone: phoneSchema.optional(),
    password: z.string().min(1),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'Either email or phone is required',
  });

export const otpVerifySchema = z.object({
  target: z.string().trim().min(4),
  channel: z.enum(['EMAIL', 'PHONE']),
  otp: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, 'OTP must be 4 to 6 digits'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16),
  newPassword: passwordSchema,
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(20),
});
