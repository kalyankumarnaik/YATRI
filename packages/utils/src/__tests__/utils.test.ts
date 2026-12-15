import { describe, expect, it } from 'vitest';
import {
  buildIdempotencyKey,
  formatInrFromPaise,
  generateNumericOtp,
  isIsoExpired,
  isWithinNightGuardWindow,
  maskEmail,
  maskPhone,
  multiplyByBps,
  redactSensitiveObject,
  splitPaiseByWeights,
  toCsv,
  verifyOtpConstantTime,
} from '../index.js';

describe('@yatri/utils currency helpers', () => {
  it('formats paise values accurately without float drift', () => {
    expect(formatInrFromPaise(0)).toBe('₹0');
    expect(formatInrFromPaise(14900)).toBe('₹149');
    expect(formatInrFromPaise(12550)).toBe('₹125.50');
    expect(formatInrFromPaise(-3505)).toBe('-₹35.05');
  });

  it('multiplies by basis points and splits proportionally preserving exact total', () => {
    expect(multiplyByBps(10000, 12500)).toBe(12500); // 1.25x
    expect(multiplyByBps(9900, 500)).toBe(495); // 5%

    const split = splitPaiseByWeights(1000, [1, 1, 1]);
    expect(split).toEqual([334, 333, 333]);
    expect(split.reduce((a, b) => a + b, 0)).toBe(1000);
  });
});

describe('@yatri/utils security & OTP helpers', () => {
  it('generates and validates fixed-digit OTPs safely', () => {
    const otp = generateNumericOtp(6);
    expect(otp).toMatch(/^\d{6}$/);
    expect(verifyOtpConstantTime(otp, otp)).toBe(true);
    expect(verifyOtpConstantTime(otp, '000001'.slice(0, 6) === otp ? '000002' : '000001')).toBe(
      false,
    );
  });

  it('masks PII and redacts nested secrets', () => {
    expect(maskEmail('passenger@yatri.in')).toBe('p***r@yatri.in');
    expect(maskPhone('+91 9876543210')).toBe('********3210');

    const redacted = redactSensitiveObject({
      email: 'a@b.com',
      password: 'secret',
      nested: { refreshToken: 'tok_123', role: 'PASSENGER' },
    });
    expect(redacted.password).toBe('[REDACTED]');
    expect(redacted.nested.refreshToken).toBe('[REDACTED]');
    expect(redacted.nested.role).toBe('PASSENGER');
  });

  it('produces deterministic idempotency keys', () => {
    const k1 = buildIdempotencyKey('pay', 'ride_1', 'order_1');
    const k2 = buildIdempotencyKey('pay', 'ride_1', 'order_1');
    const k3 = buildIdempotencyKey('pay', 'ride_2', 'order_1');
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });
});

describe('@yatri/utils time & CSV helpers', () => {
  it('detects NightGuard window across midnight in IST', () => {
    // 23:30 IST = 18:00 UTC
    expect(isWithinNightGuardWindow(new Date('2026-12-15T18:00:00Z'))).toBe(true);
    // 14:30 IST = 09:00 UTC
    expect(isWithinNightGuardWindow(new Date('2026-12-15T09:00:00Z'))).toBe(false);
    expect(isIsoExpired('2020-01-01T00:00:00Z', new Date('2026-01-01T00:00:00Z'))).toBe(true);
  });

  it('neutralizes CSV formula injection and escapes commas/quotes', () => {
    const csv = toCsv([
      { name: '=CMD()', note: 'Hello, "YATRI"' },
      { name: 'Safe', note: 'OK' },
    ]);
    expect(csv).toContain("'=CMD()");
    expect(csv).toContain('"Hello, ""YATRI"""');
  });
});
