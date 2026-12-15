"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useEffect, useLayoutEffect, useOptimistic, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { LocaleLink } from "@/components/i18n/LocaleSwitch";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { followGlass } from "@/components/liquid-glass/glass-layer";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
import { site } from "@/content/site";
import { locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { AuthMode } from "@/lib/auth/schema";
import { useSession } from "@/lib/auth/useSession";
import { format } from "@/i18n/format";
import { springSnappy } from "@/lib/motion";
import { AuthForm } from "./AuthForm";
import { LensShowcase } from "./LensShowcase";

const modeFrom = (pathname: string): AuthMode => (/\/sign-up\/?$/.test(pathname) ? "sign-up" : "sign-in");

// The card's height springs between the two forms; the content cross-fades through a blur.
const HEIGHT_SPRING = { type: "spring", stiffness: 260, damping: 30, mass: 0.9 } as const;
const contentMotion = {
  initial: { opacity: 0, y: 12, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -8, filter: "blur(6px)" },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
} as const;

interface AuthShellProps {
  lang: Locale;
  dict: Dictionary["auth"];
  skip: string;
}

/**
 * Sign in and sign up share this shell (it lives in their layout), so switching
 * between them only changes the URL: the card stays, its height springs to the
 * other form and the glass tab's lens slides across.
 */
export function AuthShell({ lang, dict, skip }: AuthShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  // The tab moves at once; the route catches up inside the transition.
  const [mode, setMode] = useOptimistic(modeFrom(pathname));
  const otherLocales = locales.filter((l) => l !== lang);
  const [session] = useSession();
  const demo = session.status === "ready" && session.demo;
  const signedIn = session.status === "ready" ? session.user : null;

  const switchTo = (next: AuthMode) => {
    if (next === mode) return;
    startTransition(() => {
      setMode(next);
      router.push(`/${lang}/${next}`, { scroll: false });
    });
  };

  const onSwitchLink = (event: MouseEvent<HTMLAnchorElement>, next: AuthMode) => {
    // Keep new-tab and modified clicks native.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    switchTo(next);
  };

  const copy = mode === "sign-up" ? dict.signUp : dict.signIn;
  const other: AuthMode = mode === "sign-up" ? "sign-in" : "sign-up";

  // The tabs aren't links: fetch the other mode ahead so the switch is instant.
  useEffect(() => {
    router.prefetch(`/${lang}/${other}`);
  }, [router, lang, other]);

  return (
    // Always dark, like the hero: the glass, fields and tokens follow (`dark:` and the theme tokens).
    <div data-theme="dark" className="relative isolate min-h-[100svh] overflow-hidden bg-[#07070c] text-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
      >
        {skip}
      </a>
      <MeshBackdrop />

      <div className="relative grid min-h-[100svh] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Landmarks (aside, header, main), so no content sits outside one. */}
        <aside aria-label={dict.showcase.eyebrow} className="hidden lg:sticky lg:top-0 lg:block lg:h-[100svh]">
          <LensShowcase dict={dict.showcase} />
        </aside>

        <div className="flex flex-col px-4 pt-6 pb-10 sm:px-8">
          <header className="flex items-center justify-between text-[14px]">
            <a
              href={`/${lang}`}
              className="flex min-h-11 items-center gap-1.5 rounded-full px-3 py-2 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <span aria-hidden>←</span>
              {dict.backHome}
            </a>
            {otherLocales.map((locale) => (
              <LocaleLink
                key={locale}
                locale={locale}
                className="flex min-h-11 items-center rounded-full px-3 py-2 text-white/80 transition hover:bg-white/10 hover:text-white"
              />
            ))}
          </header>

          <main id="main" className="flex flex-1 flex-col items-center justify-center py-10">
            {/* Below lg the showcase is gone: keep its message as a short header. */}
            <div className="mb-8 max-w-[440px] text-center lg:hidden">
              <p className="text-fine font-semibold tracking-[0.2em] text-white/70 uppercase">
                {dict.showcase.eyebrow}
              </p>
              <p className="mt-3 text-title text-white [text-shadow:0_2px_24px_rgb(0_0_0/0.55)]">
                {dict.showcase.headline.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
            </div>

            <AuthCard>
              <a href={`/${lang}`} className="mb-6 block w-fit text-[17px] font-semibold tracking-tight">
                {site.handle}
                <span className="text-accent-ink">{site.domainSuffix}</span>
              </a>

              <GlassTabs
                aria-label={dict.tabs.label}
                value={mode}
                onValueChange={switchTo}
                size="lg"
                // The shell is always dark; the kit's inactive grey reads dim on it.
                className="mb-8 w-full [&>*]:flex-1 [&_[role=radio][aria-checked=false]]:text-neutral-200 [&_[role=radio][aria-checked=false]:hover]:text-white"
                options={[
                  { value: "sign-in", label: dict.tabs.signIn },
                  { value: "sign-up", label: dict.tabs.signUp },
                ]}
              />

              {signedIn && (
                <p className="-mt-4 mb-6 rounded-[18px] bg-white/10 px-4 py-3 text-[14px]">
                  {format(dict.signedInAs, { email: signedIn.email })}{" "}
                  <a href={`/${lang}/chat`} className="font-semibold text-accent-ink underline-offset-4 hover:underline">
                    {dict.continueToChat}
                  </a>
                </p>
              )}

              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={mode} {...contentMotion}>
                  <h1 className="text-title">{copy.title}</h1>
                  <p className="mt-2 mb-8 text-body opacity-70">{copy.subtitle}</p>
                  <AuthForm mode={mode} lang={lang} dict={dict} demo={demo} />
                  <p className="mt-6 text-center text-[14px]">
                    <span className="opacity-70">{copy.switchPrompt}</span>{" "}
                    <a
                      href={`/${lang}/${other}`}
                      onClick={(event) => onSwitchLink(event, other)}
                      className="font-semibold text-accent-ink underline-offset-4 hover:underline"
                    >
                      {copy.switchLink}
                    </a>
                  </p>
                </motion.div>
              </AnimatePresence>
            </AuthCard>
          </main>
        </div>
      </div>
    </div>
  );
}

/** The frosted card; its height springs to whatever form it holds. */
function AuthCard({ children }: { children: ReactNode }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useLayoutEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.borderBoxSize[0]?.blockSize ?? inner.offsetHeight));
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      ref={cardRef}
      // Moves only: opacity on an ancestor would drop the glass from its own picture.
      initial={{ y: 24 }}
      animate={{ y: 0 }}
      transition={{ ...springSnappy, delay: 0.1 }}
      onAnimationStart={() => cardRef.current && followGlass(cardRef.current)}
      className="w-full max-w-[460px]"
    >
      <GlassCard className="w-full overflow-hidden rounded-[32px]">
        <motion.div
          initial={false}
          animate={{ height }}
          transition={HEIGHT_SPRING}
          onAnimationStart={() => cardRef.current && followGlass(cardRef.current)}
        >
          <div ref={innerRef} className="p-6 sm:p-8">
            {children}
          </div>
        </motion.div>
      </GlassCard>
    </motion.div>
  );
}
