import type { MetadataRoute } from "next";
import { projects, site } from "@/content/site";
import { localeTags, locales } from "@/i18n/config";

/** Every page in every locale, with hreflang alternates. */
export default function sitemap(): MetadataRoute.Sitemap {
  // lastModified is omitted: `new Date()` is not allowed while prerendering
  // with Cache Components, and Google mostly ignores it anyway.
  const paths = ["", ...projects.map((p) => `/projects/${p.slug}`)];

  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${site.url}/${lang}${path}`,
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.7,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [localeTags[l], `${site.url}/${l}${path}`])),
      },
    })),
  );
}
