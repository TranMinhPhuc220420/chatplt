import "server-only";
import { headers } from "next/headers";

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

/** The caller's IP as the proxy in front reports it ("unknown" without one). */
export async function clientKey(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
