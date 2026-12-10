"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { springSnappy } from "@/lib/motion";
import { GlassSurface } from "./GlassSurface";

const LINKS = [
  { href: "#work", label: "Work" },
  { href: "#story", label: "Process" },
  { href: "#contact", label: "Contact" },
];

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

  return (
    // Only transform is animated here: animating opacity on an ancestor of the
    // glass would break its backdrop sampling while the animation runs.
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
            yourname<span className={isLight ? "text-accent" : "text-accent-on-dark"}>.dev</span>
          </a>
          <ul className="hidden items-center gap-1 sm:flex">
            {LINKS.map((link) => (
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
          <a
            href="#contact"
            className="ml-2 rounded-full bg-accent px-4 py-2 font-medium text-white transition hover:bg-accent-hover"
          >
            Hire me
          </a>
        </nav>
      </GlassSurface>
    </motion.header>
  );
}
