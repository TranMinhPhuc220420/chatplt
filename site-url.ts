/**
 * The site's public origin, used for canonical URLs, hreflang, the sitemap,
 * RSS and OG images. Resolved once at build time (next.config.ts inlines it),
 * because the Worker has no build environment at runtime.
 *
 * 1. NEXT_PUBLIC_SITE_URL, when set (custom domain, Docker, Vercel).
 * 2. On Cloudflare Workers Builds (WORKERS_CI=1): the production Worker URL.
 *    Previews use it too, so a preview never claims to be the canonical page.
 * 3. Otherwise (local dev, e2e): http://localhost:3000.
 */
export const PRODUCTION_URL = "https://chatplt.dev-minhphuc.workers.dev";
export const LOCAL_URL = "http://localhost:3000";

export function resolveSiteUrl(env: Record<string, string | undefined>): string {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return new URL(explicit).origin;
  if (env.WORKERS_CI === "1") return PRODUCTION_URL;
  return LOCAL_URL;
}
