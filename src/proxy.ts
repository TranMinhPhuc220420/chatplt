import { match } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";
import { NextResponse, type NextRequest } from "next/server";
import { posts } from "@/content/blog";
import { projects } from "@/content/site";
import { LOCALE_COOKIE } from "@/i18n/cookie";
import { defaultLocale, hasLocale, locales } from "@/i18n/config";

function pickLocale(request: NextRequest): string {
  // 1. An explicit choice made with the language switcher.
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  if (saved && hasLocale(saved)) return saved;

  // 2. The browser's Accept-Language preferences.
  const headers = { "accept-language": request.headers.get("accept-language") ?? "" };
  const languages = new Negotiator({ headers }).languages();
  try {
    return match(languages, [...locales], defaultLocale);
  } catch {
    // match() throws on malformed tags such as "*" or garbage headers.
    return defaultLocale;
  }
}

/** Known slugs of each slug-based collection, by its path segment. */
const collections: Record<string, Set<string>> = {
  projects: new Set(projects.map((p) => p.slug)),
  blog: new Set(posts.map((p) => p.slug)),
};
const SLUG_PATH = /^\/([^/]+)\/(projects|blog)\/([^/]+)\/?$/;

function isKnownSlug(collection: string, rawSlug: string): boolean {
  try {
    return collections[collection]?.has(decodeURIComponent(rawSlug)) ?? false;
  } catch {
    // Malformed percent-encoding (e.g. "%E3") is simply not a known slug.
    return false;
  }
}

/**
 * - Redirect locale-less paths (e.g. "/") to "/<locale>/...".
 * - Send unknown case-study and blog slugs to the catch-all not-found route *before*
 *   rendering. With Cache Components the prerendered shell streams first, so a
 *   `notFound()` inside the page could only produce a 200 "soft 404".
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasPrefix = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasPrefix) {
    const entry = SLUG_PATH.exec(pathname);
    if (entry && !isKnownSlug(entry[2], entry[3])) {
      const url = request.nextUrl.clone();
      // No such page exists, so `[lang]/[...rest]` handles it and returns a real 404.
      url.pathname = `/${entry[1]}/not-found`;
      return NextResponse.rewrite(url);
    }
    return;
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, API routes and any path with a file extension
  // (icon.svg, robots.txt, sitemap.xml, images, ...).
  matcher: ["/((?!_next|api|_vercel|.*\\..*).*)"],
};
