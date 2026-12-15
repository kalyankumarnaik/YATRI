import { randomInt, timingSafeEqual } from 'node:crypto';

export function generateNumericOtp(digits = 4): string {
  if (!Number.isInteger(digits) || digits < 4 || digits > 8) {
    throw new RangeError('OTP digits must be an integer between 4 and 8');
  }
  const max = 10 ** digits;
  return String(randomInt(0, max)).padStart(digits, '0');
}

export function verifyOtpConstantTime(expected: string, candidate: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(candidate, 'utf8');
  if (a.length !== b.length || a.length === 0) {
    return false;
  }
  return timingSafeEqual(a, b);
}
