"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useDeferredValue, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { springSnappy, springSoft } from "@/lib/motion";
import { PostCard, type PostCardData } from "./PostCard";

interface BlogIndexProps {
  /** Every post, newest first. */
  posts: PostCardData[];
  /** Categories that have at least one post, in display order. */
  categories: { key: string; label: string }[];
  dict: Dictionary["blog"];
}

const ALL = "all";
const HASH_PREFIX = "#topic-";
/** Fired when a chip changes the hash with replaceState (which fires no hashchange). */
const FILTER_EVENT = "blog:filter";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener(FILTER_EVENT, onChange);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.removeEventListener(FILTER_EVENT, onChange);
  };
}

const readHash = () => window.location.hash;
const serverHash = () => "";

function matches(post: PostCardData, query: string): boolean {
  if (!query) return true;
  const haystack = [post.title, post.summary, post.categoryLabel, ...post.tags].join(" ").toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

/**
 * Topic chips, search and the post grid. The topic lives in the URL hash
 * (`#topic-ai`), so topic cards elsewhere on the page and shared links can
 * open the grid pre-filtered. Filtering is instant and client-side.
 */
export function BlogIndex({ posts, categories, dict }: BlogIndexProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const searchId = useId();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim());

  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const fromHash = hash.startsWith(HASH_PREFIX) ? hash.slice(HASH_PREFIX.length) : ALL;
  const active = categories.some((c) => c.key === fromHash) ? fromHash : ALL;

  // A topic link elsewhere on the page (a real hashchange): bring the grid into view.
  useEffect(() => {
    const onHashChange = () => {
      if (!window.location.hash.startsWith(HASH_PREFIX)) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      rootRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function selectTopic(key: string) {
    const url = key === ALL ? window.location.pathname + window.location.search : `${HASH_PREFIX}${key}`;
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new Event(FILTER_EVENT));
  }

  const visible = posts.filter((p) => (active === ALL || p.category === active) && matches(p, deferredQuery));
  const chips = [{ key: ALL, label: dict.all }, ...categories];
  const filtered = active !== ALL || deferredQuery !== "";

  return (
    <div ref={rootRef} id="articles" className="scroll-mt-28">
      <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-headline">{dict.latest}</h2>
          <p role="status" aria-live="polite" className="mt-2 text-body text-ink-secondary">
            {visible.length === 1 ? dict.resultsOne : format(dict.results, { count: visible.length })}
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full lg:max-w-[380px]">
          <label htmlFor={searchId} className="sr-only">
            {dict.search}
          </label>
          <SearchIcon />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.searchPlaceholder}
            autoComplete="off"
            className="h-12 w-full rounded-full border border-hairline bg-canvas pr-11 pl-11 text-[16px] text-ink placeholder:text-ink-tertiary focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={dict.clearSearch}
              className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-hairline/60 text-ink-secondary hover:text-ink"
            >
              <svg aria-hidden viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M3 3l6 6M9 3L3 9" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Topic chips */}
      <LayoutGroup id="blog-filter">
        <div role="group" aria-label={dict.filterLabel} className="-mx-6 mb-10 flex gap-2 overflow-x-auto px-6 pb-1">
          {chips.map((chip) => {
            const selected = chip.key === active;
            return (
              <button
                key={chip.key}
                type="button"
                aria-pressed={selected}
                onClick={() => selectTopic(chip.key)}
                className={cn(
                  "relative isolate shrink-0 rounded-full px-4 py-2 text-[15px] font-medium transition-colors",
                  selected ? "text-canvas" : "text-ink-secondary hover:text-ink",
                )}
              >
                {selected ? (
                  <motion.span
                    layoutId="blog-filter-pill"
                    transition={springSnappy}
                    className="absolute inset-0 -z-10 rounded-full bg-ink"
                    aria-hidden
                  />
                ) : (
                  <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-hairline/40" />
                )}
                {chip.label}
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-stage border border-dashed border-hairline py-20 text-center">
          <p className="text-lede text-ink-secondary">{dict.empty}</p>
          {filtered && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                selectTopic(ALL);
              }}
              className="rounded-full bg-ink px-5 py-2.5 text-[15px] font-medium text-canvas"
            >
              {dict.resetFilters}
            </button>
          )}
        </div>
      ) : (
        <motion.ul layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((post) => (
              <motion.li
                key={post.slug}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={springSoft}
              >
                <PostCard post={post} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-ink-tertiary"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <circle cx="8.5" cy="8.5" r="5.75" />
      <path d="M13 13l4 4" />
    </svg>
  );
}
