"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

interface Heading {
  id: string;
  text: string;
}

interface TableOfContentsProps {
  /** id of the element that holds the article's headings. */
  containerId: string;
  title: string;
  /** "sidebar": sticky list with scroll-spy. "inline": collapsible box for narrow screens. */
  variant: "sidebar" | "inline";
  className?: string;
}

/** Heading text without the hover "#" anchor (aria-hidden). */
function headingText(el: HTMLElement): string {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("[aria-hidden]").forEach((n) => n.remove());
  return clone.textContent?.trim() ?? "";
}

/**
 * Lists the article's h2 sections. Headings come from the rendered MDX (they
 * get ids in mdx-components), so posts need no front matter for this.
 */
export function TableOfContents({ containerId, title, variant, className }: TableOfContentsProps) {
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [active, setActive] = useState<string>();

  useEffect(() => {
    const container = document.getElementById(containerId);
    if (!container) return;
    const elements = [...container.querySelectorAll<HTMLElement>("h2[id]")];
    // The DOM is the source of truth here; reading it once after mount is the point.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHeadings(elements.map((el) => ({ id: el.id, text: headingText(el) })));
    if (variant !== "sidebar" || elements.length === 0) return;

    // Scroll-spy: the last heading whose top has passed a line a quarter down
    // the viewport. Measured on scroll (one rAF per frame at most).
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.25;
      let current = elements[0].id;
      for (const el of elements) if (el.getBoundingClientRect().top <= line) current = el.id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [containerId, variant]);

  if (headings.length < 2) return null;

  const list = (
    <ol className="flex flex-col">
      {headings.map((h, i) => {
        const isActive = variant === "sidebar" && h.id === active;
        return (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              aria-current={isActive ? "location" : undefined}
              className={cn(
                "flex gap-3 py-1.5 text-[14px] leading-snug transition-colors",
                variant === "sidebar" && "-ml-px border-l-2 pl-4",
                isActive
                  ? "border-accent font-medium text-ink"
                  : "border-transparent text-ink-secondary hover:text-ink",
              )}
            >
              <span className="text-ink-tertiary tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <span>{h.text}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );

  if (variant === "inline") {
    return (
      <details className={cn("group rounded-card bg-canvas-alt p-5", className)}>
        <summary className="flex cursor-pointer list-none items-center justify-between text-body font-semibold text-ink [&::-webkit-details-marker]:hidden">
          {title}
          <svg aria-hidden viewBox="0 0 12 12" className="size-3 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M2.5 4.5L6 8l3.5-3.5" />
          </svg>
        </summary>
        <div className="mt-4">{list}</div>
      </details>
    );
  }

  return (
    <nav aria-label={title} className={className}>
      <p className="mb-4 text-fine font-semibold tracking-wide text-ink-secondary uppercase">{title}</p>
      <div className="border-l border-hairline">{list}</div>
    </nav>
  );
}
