/**
 * Bounded-size in-memory TTL cache for static/semi-static catalog lookups (zones, vehicle categories)
 * when running without external Redis cache connectivity.
 */
interface CacheEntry<T> {
  value: T;
  expiresAtMs: number;
}

export class TtlCache<T = unknown> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(private readonly maxEntries = 250) {}

  get(key: string, nowMs = Date.now()): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (nowMs >= entry.expiresAtMs) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number, nowMs = Date.now()): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAtMs: nowMs + Math.max(1, ttlMs),
    });
  }

  getOrCompute(key: string, ttlMs: number, compute: () => T, nowMs = Date.now()): T {
    const cached = this.get(key, nowMs);
    if (cached !== undefined) {
      return cached;
    }
    const fresh = compute();
    this.set(key, fresh, ttlMs, nowMs);
    return fresh;
  }

  invalidatePrefix(prefix: string): number {
    let removed = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  size(): number {
    return this.store.size;
  }
}
