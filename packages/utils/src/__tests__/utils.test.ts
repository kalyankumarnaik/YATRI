import { describe, expect, it } from 'vitest';
import {
  addSecondsIso,
  assertIntegerPaise,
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
    expect(formatInrFromPaise(100005)).toBe('₹1,000.05');
    expect(formatInrFromPaise(-3505)).toBe('-₹35.05');
  });

  it('rejects floating-point or unsafe integer paise inputs', () => {
    expect(() => assertIntegerPaise(12.34, 'fare')).toThrow(RangeError);
    expect(() => assertIntegerPaise(Number.NaN, 'fare')).toThrow(RangeError);
    expect(() => assertIntegerPaise(Number.MAX_SAFE_INTEGER + 1, 'fare')).toThrow(RangeError);
    expect(assertIntegerPaise(25000, 'fare')).toBe(25000);
  });

  it('multiplies by basis points with half-up integer rounding', () => {
    expect(multiplyByBps(10000, 12500)).toBe(12500); // 1.25x
    expect(multiplyByBps(9900, 500)).toBe(495); // 5%
    expect(multiplyByBps(101, 15000)).toBe(152); // 1.515 -> 152 (remainder 5000 rounds up)
    expect(multiplyByBps(101, 14900)).toBe(150); // remainder 4900 stays 150
    expect(multiplyByBps(0, 20000)).toBe(0);
  });

  it('rejects negative bps multipliers', () => {
    expect(() => multiplyByBps(1000, -100)).toThrow(RangeError);
  });

  it('splits paise across weights preserving exact integer sum', () => {
    const split = splitPaiseByWeights(1000, [1, 1, 1]);
    expect(split).toEqual([334, 333, 333]);
    expect(split.reduce((a, b) => a + b, 0)).toBe(1000);

    const weighted = splitPaiseByWeights(5001, [0, 3, 2]);
    expect(weighted[0]).toBe(0);
    expect(weighted.reduce((a, b) => a + b, 0)).toBe(5001);
  });

  it('splits negative refund amounts proportionally across weights', () => {
    const negSplit = splitPaiseByWeights(-100, [1, 2]);
    expect(negSplit.reduce((a, b) => a + b, 0)).toBe(-100);
  });

  it('rejects invalid weight arrays on splitPaiseByWeights', () => {
    expect(() => splitPaiseByWeights(100, [])).toThrow(RangeError);
    expect(() => splitPaiseByWeights(100, [0, 0])).toThrow(RangeError);
    expect(() => splitPaiseByWeights(100, [1, -2])).toThrow(RangeError);
    expect(() => splitPaiseByWeights(100, [1.5, 2])).toThrow(RangeError);
  });
});

describe('@yatri/utils security & OTP helpers', () => {
  it('generates and validates 4-to-8 digit OTPs safely', () => {
    const otp4 = generateNumericOtp(4);
    const otp6 = generateNumericOtp(6);
    const otp8 = generateNumericOtp(8);
    expect(otp4).toMatch(/^\d{4}$/);
    expect(otp6).toMatch(/^\d{6}$/);
    expect(otp8).toMatch(/^\d{8}$/);
    expect(verifyOtpConstantTime(otp6, otp6)).toBe(true);
    expect(verifyOtpConstantTime(otp6, otp6 === '000001' ? '000002' : '000001')).toBe(false);
  });

  it('rejects out-of-range OTP digit counts and length mismatches', () => {
    expect(() => generateNumericOtp(3)).toThrow(RangeError);
    expect(() => generateNumericOtp(9)).toThrow(RangeError);
    expect(() => generateNumericOtp(4.5)).toThrow(RangeError);
    expect(verifyOtpConstantTime('1234', '12345')).toBe(false);
    expect(verifyOtpConstantTime('', '')).toBe(false);
  });

  it('masks short and normal emails cleanly', () => {
    expect(maskEmail('passenger@yatri.in')).toBe('p***r@yatri.in');
    expect(maskEmail('ab@yatri.in')).toBe('a***b@yatri.in');
    expect(maskEmail('a@yatri.in')).toBe('***');
    expect(maskEmail('invalid')).toBe('***');
  });

  it('masks phone numbers and short inputs safely', () => {
    expect(maskPhone('+91 9876543210')).toBe('********3210');
    expect(maskPhone('9876')).toBe('9876');
    expect(maskPhone('12')).toBe('****');
  });

  it('redacts sensitive secrets across deeply nested objects and arrays', () => {
    const redacted = redactSensitiveObject({
      email: 'a@b.com',
      password: 'secret',
      Authorization: 'Bearer abc',
      nested: {
        refreshToken: 'tok_123',
        cvv: '999',
        role: 'PASSENGER',
      },
      events: [{ accessToken: 'tok_a', name: 'trip' }],
      nullField: null,
      primitive: 42,
    });
    expect(redacted.password).toBe('[REDACTED]');
    expect(redacted.Authorization).toBe('[REDACTED]');
    expect(redacted.nested.refreshToken).toBe('[REDACTED]');
    expect(redacted.nested.cvv).toBe('[REDACTED]');
    expect(redacted.nested.role).toBe('PASSENGER');
    expect(redacted.events[0]?.accessToken).toBe('[REDACTED]');
    expect(redacted.events[0]?.name).toBe('trip');
    expect(redacted.nullField).toBeNull();
    expect(redacted.primitive).toBe(42);
  });

  it('produces deterministic namespace-scoped idempotency keys', () => {
    const k1 = buildIdempotencyKey('pay', 'ride_1', 'order_1');
    const k2 = buildIdempotencyKey('pay', 'ride_1', 'order_1');
    const k3 = buildIdempotencyKey('pay', 'ride_2', 'order_1');
    expect(k1).toBe(k2);
    expect(k1.startsWith('pay_')).toBe(true);
    expect(k1).not.toBe(k3);
  });
});

describe('@yatri/utils time & CSV helpers', () => {
  it('detects NightGuard boundaries across midnight in IST (+05:30)', () => {
    // 22:00 IST = 16:30 UTC (inclusive start)
    expect(isWithinNightGuardWindow(new Date('2026-12-15T16:30:00Z'))).toBe(true);
    // 21:59 IST = 16:29 UTC (just before NightGuard)
    expect(isWithinNightGuardWindow(new Date('2026-12-15T16:29:00Z'))).toBe(false);
    // 04:59 IST = 23:29 UTC previous day (inside NightGuard)
    expect(isWithinNightGuardWindow(new Date('2026-12-15T23:29:00Z'))).toBe(true);
    // 05:00 IST = 23:30 UTC (exclusive end)
    expect(isWithinNightGuardWindow(new Date('2026-12-15T23:30:00Z'))).toBe(false);
  });

  it('computes ISO expiry timestamps accurately and treats invalid dates as expired', () => {
    const base = new Date('2026-12-16T00:00:00.000Z');
    const exp = addSecondsIso(base, 300);
    expect(exp).toBe('2026-12-16T00:05:00.000Z');
    expect(isIsoExpired(exp, new Date('2026-12-16T00:04:59.000Z'))).toBe(false);
    expect(isIsoExpired(exp, new Date('2026-12-16T00:05:01.000Z'))).toBe(true);
    expect(isIsoExpired('not-an-iso-timestamp')).toBe(true);
  });

  it('neutralizes all Excel/Sheets CSV formula prefixes and escapes delimiters', () => {
    const csv = toCsv([
      { a: '=SUM(1,1)', b: '+cmd', c: '-1', d: '@user', e: '\tTab', f: '\rReturn' },
      { a: 'Hello, "YATRI"', b: null, c: undefined, d: 'line1\nline2', e: 'OK', f: 'Done' },
    ]);
    const lines = csv.split('\n');
    expect(lines[1]).toContain("'=SUM(1");
    expect(lines[1]).toContain("'+cmd");
    expect(lines[1]).toContain("'-1");
    expect(lines[1]).toContain("'@user");
    expect(lines[1]).toContain("'\tTab");
    expect(lines[1]).toContain("'\rReturn");
    expect(csv).toContain('"Hello, ""YATRI"""');
  });

  it('handles empty datasets and custom column subsets in toCsv', () => {
    expect(toCsv([])).toBe('');
    expect(toCsv([], ['city', 'rides'] as never)).toBe('city,rides');
    const subset = toCsv(
      [{ city: 'Bengaluru', internalSecret: 'x', rides: 42 }],
      ['city', 'rides'],
    );
    expect(subset).toBe('city,rides\nBengaluru,42');
  });
});
