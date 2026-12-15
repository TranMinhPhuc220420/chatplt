"use client";

/** Scrolls to the top, respecting reduced motion. */
export function BackToTop({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }}
      className="flex min-h-10 items-center gap-2 rounded-full text-[14px] text-ink-secondary transition-colors hover:text-ink"
    >
      <svg aria-hidden viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M6 10V2M2.5 5.5L6 2l3.5 3.5" />
      </svg>
      {label}
    </button>
  );
}
