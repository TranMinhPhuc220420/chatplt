import type { ComponentType } from "react";
import type { PostCardData } from "@/components/blog/PostCard";
import type { Post } from "@/content/blog";
import { localeTags, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format, formatDate } from "@/i18n/format";

/** Path of a post in a locale. */
export function postPath(lang: Locale, slug: string): string {
  return `/${lang}/blog/${slug}`;
}

/** Localize a post for cards and lists. */
export function toCardData(post: Post, lang: Locale, dict: Dictionary["blog"]): PostCardData {
  return {
    slug: post.slug,
    href: postPath(lang, post.slug),
    category: post.category,
    categoryLabel: dict.categories[post.category],
    title: post.title[lang],
    summary: post.summary[lang],
    date: post.date,
    dateLabel: formatDate(post.date, localeTags[lang]),
    readTimeLabel: format(dict.readTime, { minutes: post.readingMinutes }),
    cover: post.cover,
  };
}

/** MDX body of a post in a locale (one file per slug and locale). */
export async function loadPostBody(slug: string, lang: Locale): Promise<ComponentType> {
  const mod: { default: ComponentType } = await import(`@/content/blog/${slug}.${lang}.mdx`);
  return mod.default;
}
