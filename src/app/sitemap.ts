import type { MetadataRoute } from "next";
import { posts } from "@/content/blog";
import { LEGAL_UPDATED } from "@/content/legal";
import { projects, site } from "@/content/site";
import { localeTags, locales } from "@/i18n/config";

/** Every page in every locale, with hreflang alternates. */
export default function sitemap(): MetadataRoute.Sitemap {
  // lastModified is omitted: `new Date()` is not allowed while prerendering
  // with Cache Components, and Google mostly ignores it anyway.
  const paths: { path: string; lastModified?: string; changeFrequency: "weekly" | "monthly"; priority: number }[] = [
    { path: "", changeFrequency: "monthly", priority: 1 },
    ...projects.map((p) => ({ path: `/projects/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { path: "/blog", lastModified: posts[0]?.date, changeFrequency: "weekly", priority: 0.8 },
    // Post dates are static strings, so they are fine to prerender.
    ...posts.map((p) => ({ path: `/blog/${p.slug}`, lastModified: p.date, changeFrequency: "monthly" as const, priority: 0.6 })),
    { path: "/privacy", lastModified: LEGAL_UPDATED, changeFrequency: "monthly", priority: 0.2 },
    { path: "/terms", lastModified: LEGAL_UPDATED, changeFrequency: "monthly", priority: 0.2 },
  ];

  return paths.flatMap(({ path, lastModified, changeFrequency, priority }) =>
    locales.map((lang) => ({
      url: `${site.url}/${lang}${path}`,
      ...(lastModified && { lastModified }),
      changeFrequency,
      priority,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [localeTags[l], `${site.url}/${l}${path}`])),
      },
    })),
  );
}
