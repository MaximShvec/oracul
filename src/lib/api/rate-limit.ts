type Bucket = number[];

export class MemoryRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(private readonly maxKeys = 10_000) {}

  take(
    key: string,
    limit: number,
    windowMs: number,
    now = Date.now(),
  ): { ok: true } | { ok: false; retryAfterMs: number } {
    const recent = (this.buckets.get(key) ?? []).filter(
      (timestamp) => now - timestamp < windowMs,
    );
    if (recent.length >= limit) {
      this.touch(key, recent);
      const oldest = recent[0] ?? now;
      return { ok: false, retryAfterMs: Math.max(0, windowMs - (now - oldest)) };
    }
    recent.push(now);
    this.touch(key, recent);
    return { ok: true };
  }

  private touch(key: string, bucket: Bucket) {
    this.buckets.delete(key);
    this.buckets.set(key, bucket);
    while (this.buckets.size > this.maxKeys) {
      const oldest = this.buckets.keys().next().value;
      if (oldest === undefined) {
        return;
      }
      this.buckets.delete(oldest);
    }
  }
}

export const rateLimiter = new MemoryRateLimiter();
