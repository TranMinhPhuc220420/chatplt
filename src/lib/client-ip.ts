/**
 * The visitor's IP, as a key for rate limiting. Only headers that the hosting
 * platform sets are trusted; anything the visitor can send is not.
 *
 * - Cloudflare Workers: `cf-connecting-ip`. Cloudflare sets it on every request
 *   and replaces a value the visitor sends. `x-forwarded-for` there starts with
 *   whatever the visitor put in it.
 * - Elsewhere (Node standalone, Docker/Cloud Run, Vercel): `cf-connecting-ip` is
 *   an ordinary header the visitor can set, so it is ignored. The right-most
 *   `x-forwarded-for` entry is the one added by the nearest proxy; entries to
 *   its left can be forged. With no proxy in front, nothing here is trustworthy.
 *
 * Free of imports so `node --test` can load it.
 */

type HeaderReader = Pick<Headers, "get">;

/** `navigator.userAgent` is "Cloudflare-Workers" in workerd (compat date ≥ 2022-03-21). */
export function isCloudflareWorkers(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

export function clientIp(headers: HeaderReader, onCloudflare: boolean = isCloudflareWorkers()): string {
  if (onCloudflare) return headers.get("cf-connecting-ip")?.trim() || "unknown";
  const hops = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);
  return hops.at(-1) ?? "unknown";
}
