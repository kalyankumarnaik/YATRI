/**
 * Integer-only INR / paise currency utilities.
 * Never uses floating-point arithmetic for financial settlement.
 */

export function assertIntegerPaise(amountPaise: number, label = 'amount'): number {
  if (!Number.isSafeInteger(amountPaise)) {
    throw new RangeError(`${label} must be a safe integer in paise, got ${amountPaise}`);
  }
  return amountPaise;
}

export function formatInrFromPaise(amountPaise: number): string {
  assertIntegerPaise(amountPaise, 'amountPaise');
  const sign = amountPaise < 0 ? '-' : '';
  const abs = Math.abs(amountPaise);
  const rupees = Math.floor(abs / 100);
  const paise = abs % 100;
  const rupeesFormatted = rupees.toLocaleString('en-IN');
  return paise === 0
    ? `${sign}₹${rupeesFormatted}`
    : `${sign}₹${rupeesFormatted}.${String(paise).padStart(2, '0')}`;
}

/**
 * Multiplies integer paise by basis points (10000 bps = 1.00x), rounding to nearest integer.
 */
export function multiplyByBps(amountPaise: number, bps: number): number {
  assertIntegerPaise(amountPaise, 'amountPaise');
  assertIntegerPaise(bps, 'bps');
  if (bps < 0) {
    throw new RangeError(`bps cannot be negative: ${bps}`);
  }
  const product = amountPaise * bps;
  const remainder = product % 10_000;
  const base = Math.trunc(product / 10_000);
  return remainder >= 5_000 ? base + 1 : remainder <= -5_000 ? base - 1 : base;
}

/**
 * Splits totalPaise proportionally across integer weights, guaranteeing sum(parts) === totalPaise.
 */
export function splitPaiseByWeights(totalPaise: number, weights: readonly number[]): number[] {
  assertIntegerPaise(totalPaise, 'totalPaise');
  if (weights.length === 0) {
    throw new RangeError('weights must not be empty');
  }
  const sanitized = weights.map((w) => {
    if (!Number.isSafeInteger(w) || w < 0) {
      throw new RangeError(`weight must be a non-negative integer, got ${w}`);
    }
    return w;
  });
  const totalWeight = sanitized.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) {
    throw new RangeError('sum of weights must be positive');
  }

  const shares = sanitized.map((w) => Math.trunc((totalPaise * w) / totalWeight));
  let allocated = shares.reduce((acc, s) => acc + s, 0);
  let remainder = totalPaise - allocated;
  const step = remainder >= 0 ? 1 : -1;

  for (let i = 0; remainder !== 0; i = (i + 1) % shares.length) {
    if (sanitized[i]! > 0) {
      shares[i] = shares[i]! + step;
      allocated += step;
      remainder = totalPaise - allocated;
    }
  }
  return shares;
}
