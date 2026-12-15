"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LOCALE_COOKIE } from "@/i18n/cookie";
import { localeNames, locales, type Locale } from "@/i18n/config";

/** Same page in another locale: swaps the first path segment. */
export function localizedPath(pathname: string, target: Locale): string {
  const segments = pathname.split("/");
  segments[1] = target;
  return segments.join("/") || `/${target}`;
}

export function rememberLocale(locale: Locale) {
  // One year; read by src/proxy.ts when the visitor next lands on "/".
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

interface LocaleLinkProps {
  locale: Locale;
  className?: string;
  children?: ReactNode;
  onNavigate?: () => void;
}

/** Link to the current page in `locale`, remembering the choice. */
export function LocaleLink({ locale, className, children, onNavigate }: LocaleLinkProps) {
  const pathname = usePathname();
  return (
    <a
      href={localizedPath(pathname, locale)}
      hrefLang={locale}
      lang={locale}
      className={className}
      onClick={() => {
        rememberLocale(locale);
        onNavigate?.();
      }}
    >
      {children ?? localeNames[locale]}
    </a>
  );
}

/** "English · 日本語" list with the current locale marked. */
export function LocaleList({
  current,
  label,
  className,
}: {
  current: Locale;
  label: string;
  className?: string;
}) {
  return (
    <ul aria-label={label} className={className}>
      {locales.map((locale) => (
        <li key={locale}>
          {locale === current ? (
            <span aria-current="true" className="font-semibold text-ink">
              {localeNames[locale]}
            </span>
          ) : (
            <LocaleLink locale={locale} className="inline-block py-1.5 hover:text-ink hover:underline" />
          )}
        </li>
      ))}
    </ul>
  );
}
