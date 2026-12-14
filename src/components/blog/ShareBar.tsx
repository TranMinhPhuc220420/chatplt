"use client";

import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";

interface ShareBarProps {
  /** Absolute URL of the post. */
  url: string;
  title: string;
  dict: Dictionary["blog"];
  /** "vertical" stacks the buttons, for the article's sticky side rail. */
  orientation?: "horizontal" | "vertical";
  className?: string;
}

const button =
  "flex size-10 items-center justify-center rounded-full bg-hairline/40 text-ink transition-colors hover:bg-hairline/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Share links + copy-link button, like the share row on Apple Newsroom articles. */
export function ShareBar({ url, title, dict, orientation = "horizontal", className }: ShareBarProps) {
  const vertical = orientation === "vertical";
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard API is unavailable (insecure context, denied permission):
      // fall back to a hidden textarea and execCommand.
      const area = document.createElement("textarea");
      area.value = url;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      if (!ok) return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  const encodedUrl = encodeURIComponent(url);
  const networks = [
    {
      name: "X",
      href: `https://x.com/intent/post?url=${encodedUrl}&text=${encodeURIComponent(title)}`,
      icon: <XIcon />,
    },
    {
      name: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: <LinkedInIcon />,
    },
    {
      name: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: <FacebookIcon />,
    },
  ];

  return (
    <div className={cn("flex gap-3", vertical ? "flex-col items-start" : "items-center", className)}>
      <span className={vertical ? "text-fine font-semibold tracking-wide text-ink-secondary uppercase" : "sr-only"}>
        {vertical ? dict.shareTitle : dict.share}
      </span>
      <ul className="flex items-center gap-2">
        {networks.map((n) => (
          <li key={n.name}>
            <a
              href={n.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={format(dict.shareOn, { network: n.name })}
              title={format(dict.shareOn, { network: n.name })}
              className={button}
            >
              {n.icon}
            </a>
          </li>
        ))}
        <li>
          <button type="button" onClick={copy} aria-label={dict.copyLink} title={dict.copyLink} className={button}>
            {copied ? <CheckIcon /> : <LinkIcon />}
          </button>
        </li>
      </ul>
      <span role="status" aria-live="polite" className={cn("text-fine text-ink-secondary transition-opacity", copied ? "opacity-100" : "opacity-0")}>
        {copied ? dict.copied : ""}
      </span>
    </div>
  );
}

function XIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58l11.09 14.47Z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.83v1.54h.05c.53-1 1.84-2.06 3.79-2.06 4.05 0 4.8 2.67 4.8 6.13V21h-4v-4.96c0-1.18-.02-2.7-1.65-2.7-1.65 0-1.9 1.29-1.9 2.62V21h-4V9.75Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <path d="M13.5 21v-7.5h2.53l.38-2.94H13.5V8.69c0-.85.24-1.43 1.46-1.43h1.56V4.63c-.27-.04-1.2-.12-2.27-.12-2.25 0-3.79 1.37-3.79 3.89v2.16H7.92v2.94h2.54V21h3.04Z" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
