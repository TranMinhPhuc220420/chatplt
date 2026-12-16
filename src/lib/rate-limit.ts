import "server-only";
import { headers } from "next/headers";
import { clientIp } from "./client-ip";

/**
 * Best-effort, per-instance sliding-window rate limiter. On serverless every
 * instance has its own memory, so use Upstash/Redis or a WAF rule if abuse
 * becomes a problem.
 */
export function createRateLimiter({ windowMs, max, maxKeys = 10_000 }: { windowMs: number; max: number; maxKeys?: number }) {
  const hits = new Map<string, number[]>();

  /** Records a hit for `key` and says whether it is over the limit. */
  return function limited(key: string): boolean {
    const now = Date.now();
    // Bound memory: drop keys whose window has fully expired.
    if (hits.size > maxKeys) {
      for (const [k, times] of hits) if (now - times[times.length - 1] >= windowMs) hits.delete(k);
    }
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    recent.push(now);
    hits.set(key, recent);
    return recent.length > max;
  };
}

/**
 * The caller's IP from a header the platform sets: `cf-connecting-ip` on
 * Cloudflare, the nearest proxy's `x-forwarded-for` hop elsewhere ("unknown"
 * without one). See client-ip.ts.
 */
export async function clientKey(): Promise<string> {
  return clientIp(await headers());
}
