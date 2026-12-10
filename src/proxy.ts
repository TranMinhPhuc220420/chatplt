import { match } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";
import { NextResponse, type NextRequest } from "next/server";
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

const projectSlugs = new Set<string>(projects.map((p) => p.slug));
const PROJECT_PATH = /^\/([^/]+)\/projects\/([^/]+)\/?$/;

function isKnownProject(rawSlug: string): boolean {
  try {
    return projectSlugs.has(decodeURIComponent(rawSlug));
  } catch {
    // Malformed percent-encoding (e.g. "%E3") is simply not a project.
    return false;
  }
}

/**
 * - Redirect locale-less paths (e.g. "/") to "/<locale>/...".
 * - Send unknown case-study slugs to the catch-all not-found route *before*
 *   rendering. With Cache Components the prerendered shell streams first, so a
 *   `notFound()` inside the page could only produce a 200 "soft 404".
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasPrefix = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasPrefix) {
    const project = PROJECT_PATH.exec(pathname);
    if (project && !isKnownProject(project[2])) {
      const url = request.nextUrl.clone();
      // No such page exists, so `[lang]/[...rest]` handles it and returns a real 404.
      url.pathname = `/${project[1]}/not-found`;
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
