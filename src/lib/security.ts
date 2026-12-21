import { timingSafeEqual } from 'node:crypto';

/**
 * In-memory fixed-window rate limiter. Per-instance on Vercel (resets on
 * cold start), so it bounds abuse rather than guaranteeing a global cap;
 * combined with input caps + AI timeouts it stops quota-drain loops.
 * Swap the store for Upstash/KV if a hard global cap is ever needed.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 10000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    }
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

/** AI guard: burst 10/min + daily cap 60/day per IP. */
export function aiRateLimitOk(ip: string): boolean {
  return rateLimit(`ai:min:${ip}`, 10, 60_000) && rateLimit(`ai:day:${ip}`, 60, 86_400_000);
}

export function clientIp(headers: Headers): string {
  return (
    headers.get('x-real-ip')?.trim() ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  );
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Only https URLs may be stored/rendered as apply/source links. */
export function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Escape JSON for safe embedding inside a <script> JSON-LD tag. */
export function escapeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}
