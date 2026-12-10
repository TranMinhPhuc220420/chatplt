"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { LocaleLink } from "@/components/i18n/LocaleSwitch";
import { navSections, site } from "@/content/site";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useResolvedTheme } from "@/hooks/useTheme";
import { locales, localeNames, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { cn } from "@/lib/cn";
import { springSnappy } from "@/lib/motion";
import { GlassSurface } from "./GlassSurface";

type NavTheme = "dark" | "light";

/**
 * Reads `data-nav-theme` of the section currently under the floating nav.
 * "light" sections are only light in light mode; in dark mode everything
 * adaptive is dark, so the nav stays in its dark style.
 */
function useNavTheme(): NavTheme {
  const [sectionTheme, setSectionTheme] = useState<NavTheme>("dark");
  const resolved = useResolvedTheme();

  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-nav-theme]");
    if (sections.length === 0) return;

    // A thin horizontal band near the top of the viewport, where the nav sits.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const theme = (entry.target as HTMLElement).dataset.navTheme;
            setSectionTheme(theme === "light" ? "light" : "dark");
          }
        }
      },
      { rootMargin: "-40px 0px -92% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return resolved === "dark" ? "dark" : sectionTheme;
}

interface GlassNavProps {
  lang: Locale;
  dict: Dictionary["nav"];
}

/** Floating capsule navigation on liquid glass. */
export function GlassNav({ lang, dict }: GlassNavProps) {
  const theme = useNavTheme();
  const isLight = theme === "light";
  const isWide = useMediaQuery("(min-width: 768px)");
  const [menuOpen, setMenuOpen] = useState(false);
  // The mobile menu only exists below md; derive instead of syncing state.
  const showMenu = menuOpen && !isWide;
  const otherLocales = locales.filter((l) => l !== lang);
  // Absolute anchors so the nav also works on case study pages.
  const home = `/${lang}`;

  // Close the mobile menu with Escape.
  useEffect(() => {
    if (!showMenu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showMenu]);

  const hover = isLight ? "hover:bg-black/5" : "hover:bg-white/10";

  return (
    <>
      {/* Only transform is animated here: animating opacity on an ancestor of the
          glass would break its backdrop sampling while the animation runs. */}
      <motion.header
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ ...springSnappy, delay: 0.2 }}
        className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 will-change-transform"
      >
        <GlassSurface
          className="pointer-events-auto"
          tone={isLight ? "light" : "dark"}
          tintClassName={isLight ? "bg-white/55" : "bg-black/40"}
          cornerRadius={999}
          displacementScale={56}
          blurAmount={0.2}
          saturation={160}
          elasticity={0.12}
        >
          <nav
            aria-label={dict.label}
            className="flex items-center gap-2 py-2 pr-2 pl-6 text-[14px] whitespace-nowrap transition-colors duration-300"
          >
            <a href={`${home}#top`} className="mr-4 font-semibold tracking-tight">
              {site.handle}
              <span className={isLight ? "text-accent-ink" : "text-accent-on-dark"}>
                {site.domainSuffix}
              </span>
            </a>
            <ul className="hidden items-center gap-1 md:flex">
              {navSections.map((section) => (
                <li key={section}>
                  <a
                    href={`${home}#${section}`}
                    className={cn("rounded-full px-2.5 py-2 opacity-80 transition hover:opacity-100 lg:px-4", hover)}
                  >
                    {dict.sections[section]}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={`/${lang}/chat`}
                  className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-2 opacity-80 transition hover:opacity-100 lg:px-4", hover)}
                >
                  <SparkIcon />
                  {dict.chat}
                </a>
              </li>
              {otherLocales.map((locale) => (
                <li key={locale}>
                  <LocaleLink
                    locale={locale}
                    className={cn("rounded-full px-2 py-2 opacity-60 transition hover:opacity-100 lg:px-3", hover)}
                  />
                </li>
              ))}
            </ul>
            <button
              type="button"
              aria-expanded={showMenu}
              aria-controls="mobile-menu"
              aria-label={showMenu ? dict.closeMenu : dict.openMenu}
              onClick={() => setMenuOpen((open) => !open)}
              className={cn(
                "flex size-9 items-center justify-center rounded-full transition md:hidden",
                hover,
              )}
            >
              <MenuIcon open={showMenu} />
            </button>
            <a
              href={`${home}#contact`}
              className="ml-1 rounded-full bg-accent px-4 py-2 font-medium whitespace-nowrap text-white transition hover:bg-accent-hover md:ml-2"
            >
              {dict.hire}
            </a>
          </nav>
        </GlassSurface>
      </motion.header>

      {/*
        Mobile sheet: CSS glass only, one more SVG filter is not worth it here.
        Rendered outside the animated header: inside it, Chromium skipped the
        sheet's backdrop-filter blur.
      */}
      <AnimatePresence>
        {showMenu && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={springSnappy}
            className={cn(
              "glass-fallback fixed inset-x-4 top-20 z-50 mx-auto max-w-[360px] rounded-[28px] p-2",
              isLight ? "glass-fallback--light text-ink" : "bg-black/50 text-white",
            )}
          >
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
                  href={`/${lang}/chat`}
                  className={cn("flex items-center gap-2 rounded-[20px] px-4 py-3 text-[17px] transition", hover)}
                >
                  <SparkIcon />
                  {dict.chat}
                </a>
              </li>
            </ul>
            <div
              className={cn(
                "mx-4 mt-2 flex items-center gap-4 border-t pt-3 pb-2 text-[15px]",
                isLight ? "border-black/10" : "border-white/15",
              )}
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
