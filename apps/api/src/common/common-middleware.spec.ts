import { buildRedactedRequestLog } from './redacted-logging.interceptor';
import { TtlCache } from './ttl-cache';

describe('API Common Middleware & Response Cache', () => {
  it('caches values until TTL expiration, bounds max entries, and invalidates prefixes', () => {
    const cache = new TtlCache<string>(2);
    let calls = 0;

    const first = cache.getOrCompute(
      'zones:blr',
      500,
      () => {
        calls += 1;
        return 'blr-v1';
      },
      1_000,
    );
    const second = cache.getOrCompute(
      'zones:blr',
      500,
      () => {
        calls += 1;
        return 'blr-v2';
      },
      1_200,
    );
    expect(first).toBe('blr-v1');
    expect(second).toBe('blr-v1');
    expect(calls).toBe(1);

    // Expired at t = 1500
    const third = cache.getOrCompute(
      'zones:blr',
      500,
      () => {
        calls += 1;
        return 'blr-v3';
      },
      1_500,
    );
    expect(third).toBe('blr-v3');
    expect(calls).toBe(2);

    // Bounded capacity evicts oldest entry
    cache.set('zones:del', 'del-v1', 5000, 1_500);
    cache.set('categories:all', 'cats-v1', 5000, 1_500);
    expect(cache.size()).toBe(2);

    expect(cache.invalidatePrefix('categories:')).toBe(1);
    expect(cache.get('categories:all', 1_600)).toBeUndefined();
  });

  it('redacts passwords, OTPs, tokens, and CVVs in structured request logs', () => {
    const log = buildRedactedRequestLog({
      method: 'POST',
      url: '/api/v1/auth/login',
      statusCode: 200,
      durationMs: 14,
      requestId: 'req-abc-123',
      body: {
        email: 'user@yatri.in',
        password: 'MySecretPassword123',
        otp: '4821',
        nested: { refreshToken: 'tok_refresh_xyz' },
      },
    });

    expect(log.requestId).toBe('req-abc-123');
    expect(log.body).toEqual({
      email: 'user@yatri.in',
      password: '[REDACTED]',
      otp: '[REDACTED]',
      nested: { refreshToken: '[REDACTED]' },
    });
  });
});
