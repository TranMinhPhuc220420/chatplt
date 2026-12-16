/**
 * Resolves the site's public origin (canonical links, hreflang, sitemap, RSS,
 * OG images). Kept free of imports so `node --test` and next.config.ts can
 * load it directly.
 */

export interface SiteUrlEnv {
  NEXT_PUBLIC_SITE_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  NODE_ENV?: string;
}

export const DEV_SITE_URL = "http://localhost:3000";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]"]);

/** An http(s) origin without a trailing slash, or `null` if `value` isn't one. */
function origin(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.href.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function isLocalUrl(value: string): boolean {
  try {
    return LOCAL_HOSTS.has(new URL(value).hostname);
  } catch {
    return false;
  }
}

/**
 * In order:
 * 1. `NEXT_PUBLIC_SITE_URL`, when it is a valid http(s) URL.
 * 2. `VERCEL_PROJECT_PRODUCTION_URL` (set on Vercel builds, host only).
 * 3. Outside production (`next dev`): localhost.
 * 4. Any other production build: `productionUrl`. That includes Workers Builds
 *    of preview branches, on purpose: a preview's canonical should point at
 *    production rather than compete with it.
 *
 * A production build never resolves to a local address: a stray
 * `NEXT_PUBLIC_SITE_URL=http://localhost:3000` in CI falls through to step 4.
 */
export function resolveSiteUrl(env: SiteUrlEnv, productionUrl: string): string {
  const production = env.NODE_ENV === "production";
  const candidates = [
    origin(env.NEXT_PUBLIC_SITE_URL),
    env.VERCEL_PROJECT_PRODUCTION_URL ? origin(`https://${env.VERCEL_PROJECT_PRODUCTION_URL}`) : null,
  ];
  for (const url of candidates) {
    if (url && !(production && isLocalUrl(url))) return url;
  }
  return production ? (origin(productionUrl) ?? productionUrl) : DEV_SITE_URL;
}
