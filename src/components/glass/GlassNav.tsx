"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { navLinks, site } from "@/content/site";
import { cn } from "@/lib/cn";
import { springSnappy } from "@/lib/motion";
import { GlassSurface } from "./GlassSurface";


type NavTheme = "dark" | "light";

/**
 * Reads `data-nav-theme` of the section currently under the floating nav,
 * so the nav can switch text color over light sections.
 */
function useNavTheme(): NavTheme {
  const [theme, setTheme] = useState<NavTheme>("dark");

  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-nav-theme]");
    if (sections.length === 0) return;

    // A thin horizontal band near the top of the viewport, where the nav sits.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setTheme((entry.target as HTMLElement).dataset.navTheme === "light" ? "light" : "dark");
          }
        }
      },
      { rootMargin: "-40px 0px -92% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return theme;
}

/** Floating capsule navigation on liquid glass. */
export function GlassNav() {
  const theme = useNavTheme();
  const isLight = theme === "light";
  const isWide = useMediaQuery("(min-width: 768px)");
  const [menuOpen, setMenuOpen] = useState(false);
  // The mobile menu only exists below md; derive instead of syncing state.
  const showMenu = menuOpen && !isWide;

  // Close the mobile menu with Escape.
  useEffect(() => {
    if (!showMenu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showMenu]);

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
            aria-label="Primary"
            className="flex items-center gap-2 py-2 pr-2 pl-6 text-[14px] transition-colors duration-300"
          >
            <a href="#top" className="mr-4 font-semibold tracking-tight">
              {site.handle}
              <span className={isLight ? "text-accent-ink" : "text-accent-on-dark"}>{site.domainSuffix}</span>
            </a>
            <ul className="hidden items-center gap-1 md:flex">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className={cn(
                      "rounded-full px-4 py-2 opacity-80 transition hover:opacity-100",
                      isLight ? "hover:bg-black/5" : "hover:bg-white/10",
                    )}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              aria-expanded={showMenu}
              aria-controls="mobile-menu"
              aria-label={showMenu ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((open) => !open)}
              className={cn(
                "flex size-9 items-center justify-center rounded-full transition md:hidden",
                isLight ? "hover:bg-black/5" : "hover:bg-white/10",
              )}
            >
              <MenuIcon open={showMenu} />
            </button>
            <a
              href="#contact"
              className="ml-1 rounded-full bg-accent px-4 py-2 font-medium text-white transition hover:bg-accent-hover md:ml-2"
            >
              Hire me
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
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "block rounded-[20px] px-4 py-3 text-[17px] transition",
                      isLight ? "hover:bg-black/5" : "hover:bg-white/10",
                    )}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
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
