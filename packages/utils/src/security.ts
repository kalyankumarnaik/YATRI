import { createHash } from 'node:crypto';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'signature',
  'authorization',
  'otp',
  'cardnumber',
  'cvv',
]);

export function buildIdempotencyKey(namespace: string, ...parts: readonly string[]): string {
  const digest = createHash('sha256')
    .update(`${namespace}:${parts.join(':')}`)
    .digest('hex')
    .slice(0, 32);
  return `${namespace}_${digest}`;
}

export function maskEmail(email: string): string {
  const atIndex = email.indexOf('@');
  if (atIndex <= 1) {
    return '***';
  }
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) {
    return '****';
  }
  return `${'*'.repeat(digits.length - 4)}${digits.slice(-4)}`;
}

export function redactSensitiveObject<T>(input: T): T {
  if (input === null || typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => redactSensitiveObject(item)) as T;
  }
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      output[key] = '[REDACTED]';
    } else {
      output[key] = redactSensitiveObject(value);
    }
  }
  return output as T;
}
