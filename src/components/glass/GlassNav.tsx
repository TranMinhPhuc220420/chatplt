"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { LocaleLink } from "@/components/i18n/LocaleSwitch";
import { navSections, site } from "@/content/site";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { locales, localeNames, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { cn } from "@/lib/cn";
import { springSnappy } from "@/lib/motion";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { followGlass } from "@/components/liquid-glass/glass-layer";
import { GlassButton } from "./GlassButton";

interface GlassNavProps {
  lang: Locale;
  dict: Dictionary["nav"];
}

/**
 * Floating capsule navigation on Liquid Glass UI. Text colour follows the tone
 * the glass settles on over each section, so no per-section theming is needed.
 */
export function GlassNav({ lang, dict }: GlassNavProps) {
  const headerRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const isWide = useMediaQuery("(min-width: 768px)");
  const [menuOpen, setMenuOpen] = useState(false);
  // The mobile menu only exists below md; derive instead of syncing state.
  const showMenu = menuOpen && !isWide;
  const otherLocales = locales.filter((l) => l !== lang);
  // Absolute anchors so the nav also works on case study pages.
  const home = `/${lang}`;

  // Close the mobile menu with Escape (focus goes back to the toggle, not
  // to <body>) or with a tap outside the sheet and the bar.
  useEffect(() => {
    if (!showMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (sheetRef.current?.contains(target) || headerRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [showMenu]);

  const hover = "hover:bg-current/10";

  return (
    <>
      {/* The glass is told to follow while the header slides in (followGlass). */}
      <motion.header
        ref={headerRef}
        onAnimationStart={() => headerRef.current && followGlass(headerRef.current)}
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ ...springSnappy, delay: 0.2 }}
        className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 will-change-transform"
      >
        <GlassCard className="pointer-events-auto rounded-full">
          <nav
            aria-label={dict.label}
            className="flex items-center gap-2 py-1.5 pr-1.5 pl-6 text-[14px] whitespace-nowrap"
          >
            <a href={`${home}#top`} className="mr-2 font-semibold tracking-tight lg:mr-4">
              {site.handle}
              <span className="text-accent-on-dark">
                {site.domainSuffix}
              </span>
            </a>
            <ul className="hidden items-center gap-1 md:flex">
              {navSections.map((section) => (
                <li key={section}>
                  <a
                    href={`${home}#${section}`}
                    className={cn("rounded-full px-2 py-2 opacity-80 transition hover:opacity-100 lg:px-4", hover)}
                  >
                    {dict.sections[section]}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={`/${lang}/blog`}
                  className={cn("rounded-full px-2 py-2 opacity-80 transition hover:opacity-100 lg:px-4", hover)}
                >
                  {dict.blog}
                </a>
              </li>
              <li>
                <a
                  href={`/${lang}/chat`}
                  className={cn("flex items-center gap-1.5 rounded-full px-2 py-2 opacity-80 transition hover:opacity-100 lg:px-4", hover)}
                >
                  <SparkIcon />
                  {dict.chat}
                </a>
              </li>
              {/* Below xl the bar has no room for it (JA overflows): the mobile sheet and the chat header have it. */}
              <li className="hidden xl:list-item">
                <a
                  href={`/${lang}/sign-in`}
                  className={cn("rounded-full px-2 py-2 opacity-80 transition hover:opacity-100 lg:px-4", hover)}
                >
                  {dict.signIn}
                </a>
              </li>
              {/* Between md and lg the bar is too tight for it; the footer still has the switch. */}
              {otherLocales.map((locale) => (
                <li key={locale} className="hidden lg:list-item">
                  <LocaleLink
                    locale={locale}
                    className={cn("rounded-full px-2 py-2 opacity-60 transition hover:opacity-100 lg:px-3", hover)}
                  />
                </li>
              ))}
            </ul>
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={showMenu}
              aria-controls="mobile-menu"
              aria-label={showMenu ? dict.closeMenu : dict.openMenu}
              onClick={() => setMenuOpen((open) => !open)}
              className={cn(
                "flex size-11 items-center justify-center rounded-full transition md:hidden",
                hover,
              )}
            >
              <MenuIcon open={showMenu} />
            </button>
            <GlassButton href={`${home}#contact`} size="md" className="ml-1 md:ml-2">
              {dict.hire}
            </GlassButton>
          </nav>
        </GlassCard>
      </motion.header>

      {/* Mobile sheet: a glass card, followed while it springs open. */}
      <AnimatePresence>
        {showMenu && (
          <motion.div
            id="mobile-menu"
            ref={sheetRef}
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={springSnappy}
            onAnimationStart={() => sheetRef.current && followGlass(sheetRef.current)}
            className="fixed inset-x-4 top-20 z-50 mx-auto max-w-[360px]"
          >
            <GlassCard className="p-2">
              <ul className="flex flex-col">
                {navSections.map((section) => (
                  <li key={section}>
                    <a
                      href={`${home}#${section}`}
                      onClick={() => setMenuOpen(false)}
                      className={cn("block rounded-[20px] px-4 py-3 text-[17px] transition", hover)}
                    >
                      {dict.sections[section]}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href={`/${lang}/blog`}
                    className={cn("block rounded-[20px] px-4 py-3 text-[17px] transition", hover)}
                  >
                    {dict.blog}
                  </a>
                </li>
                <li>
                  <a
                    href={`/${lang}/chat`}
                    className={cn("flex items-center gap-2 rounded-[20px] px-4 py-3 text-[17px] transition", hover)}
                  >
                    <SparkIcon />
                    {dict.chat}
                  </a>
                </li>
                <li>
                  <a
                    href={`/${lang}/sign-in`}
                    className={cn("block rounded-[20px] px-4 py-3 text-[17px] transition", hover)}
                  >
                    {dict.signIn}
                  </a>
                </li>
              </ul>
              <div
                className="mx-4 mt-2 flex items-center gap-4 border-t border-current/15 pt-3 pb-2 text-[15px]"
              >
                <span className="opacity-60">{dict.language}</span>
                {otherLocales.map((locale) => (
                  <LocaleLink
                    key={locale}
                    locale={locale}
                    onNavigate={() => setMenuOpen(false)}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {localeNames[locale]}
                  </LocaleLink>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path
        d={open ? "M4 4l10 10M14 4L4 14" : "M2 6h14M2 12h14"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
      <path d="M8 0c.4 3.9 2.1 5.6 6 6-3.9.4-5.6 2.1-6 6-.4-3.9-2.1-5.6-6-6 3.9-.4 5.6-2.1 6-6Zm5.5 10c.2 1.8 1 2.6 2.5 2.75-1.5.15-2.3.95-2.5 2.75-.2-1.8-1-2.6-2.5-2.75 1.5-.15 2.3-.95 2.5-2.75Z" />
    </svg>
  );
}
