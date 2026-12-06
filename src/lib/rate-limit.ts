import 'server-only';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const memoryStore = new Map<string, RateLimitEntry>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    try {
      const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
      const incrRes = await fetch(`${upstashUrl}/incr/${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${upstashToken}` },
        cache: 'no-store',
      });
      if (incrRes.ok) {
        const incrData = (await incrRes.json()) as { result?: number };
        const count = Number(incrData.result ?? 1);
        if (count === 1) {
          await fetch(`${upstashUrl}/expire/${encodeURIComponent(key)}/${windowSec}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${upstashToken}` },
            cache: 'no-store',
          });
        }
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          resetAt: Date.now() + windowMs,
        };
      }
    } catch {
      // Fall back to in-memory limiter if Upstash is unreachable
    }
  }

  const now = Date.now();
  const existing = memoryStore.get(key);

  if (!existing || now >= existing.resetAt) {
    const next: RateLimitEntry = { count: 1, resetAt: now + windowMs };
    memoryStore.set(key, next);
    return { allowed: true, remaining: limit - 1, resetAt: next.resetAt };
  }

  existing.count += 1;
  memoryStore.set(key, existing);
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}
