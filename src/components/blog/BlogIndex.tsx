"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { cn } from "@/lib/cn";
import { springSnappy, springSoft } from "@/lib/motion";
import { PostCard, type PostCardData } from "./PostCard";

interface BlogIndexProps {
  /** Every post, newest first. */
  posts: PostCardData[];
  /** Slug of the featured post, left out of the "All" grid (it sits above). */
  featuredSlug?: string;
  /** Categories that have at least one post, in display order. */
  categories: { key: string; label: string }[];
  dict: Dictionary["blog"];
}

const ALL = "all";

/** Category chips + post grid. Filtering is instant and client-side. */
export function BlogIndex({ posts, featuredSlug, categories, dict }: BlogIndexProps) {
  const [active, setActive] = useState<string>(ALL);

  const visible =
    active === ALL
      ? posts.filter((p) => p.slug !== featuredSlug)
      : posts.filter((p) => p.category === active);

  const chips = [{ key: ALL, label: dict.all }, ...categories];

  return (
    <div>
      <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="text-title">{dict.latest}</h2>
        <LayoutGroup id="blog-filter">
          <div role="group" aria-label={dict.filterLabel} className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 md:mx-0 md:px-0">
            {chips.map((chip) => {
              const selected = chip.key === active;
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActive(chip.key)}
                  className={cn(
                    "relative shrink-0 rounded-full px-4 py-2 text-[15px] font-medium transition-colors",
                    selected ? "text-canvas" : "text-ink-secondary hover:text-ink",
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId="blog-filter-pill"
                      transition={springSnappy}
                      className="absolute inset-0 -z-0 rounded-full bg-ink"
                      aria-hidden
                    />
                  )}
                  {!selected && <span aria-hidden className="absolute inset-0 rounded-full bg-hairline/40" />}
                  <span className="relative">{chip.label}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      {visible.length === 0 ? (
        <p className="py-16 text-center text-lede text-ink-secondary">{dict.empty}</p>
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
