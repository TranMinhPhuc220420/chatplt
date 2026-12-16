import { resolveSiteUrl } from "./site-url.ts";

/**
 * Where the site lives in production. Every production build without
 * `NEXT_PUBLIC_SITE_URL` uses it for canonical links, hreflang, the sitemap
 * and OG images, so it must be the real domain (placeholder until then: the
 * build warns, see site-check.ts).
 */
export const PRODUCTION_URL = "https://chatplt.dev-minhphuc.workers.dev";

/**
 * Language-independent site data: identity, links, and the structural data
 * of features and projects. All human-readable copy lives in the
 * dictionaries under `src/i18n/dictionaries/`.
 */

export const site = {
  name: "Your Name",
  handle: "yourname",
  domainSuffix: ".dev",
  email: "hello@example.com",
  /** Public URL, used for metadata, sitemap and OG image links (see site-url.ts). */
  // Each variable is spelled out so Next can inline NEXT_PUBLIC_* and NODE_ENV.
  url: resolveSiteUrl(
    {
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
      VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
      NODE_ENV: process.env.NODE_ENV,
    },
    PRODUCTION_URL,
  ),
  socials: [
    { label: "GitHub", href: "https://github.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
    { label: "Upwork", href: "https://www.upwork.com/" },
  ],
} as const;

/** Section anchors, in nav order. Labels come from the dictionary. */
export const navSections = ["work", "projects", "story", "contact"] as const;
export type NavSection = (typeof navSections)[number];

/** One icon per feature; titles/bodies are in the dictionary, same order. */
export const featureIcons = ["⚡️", "🧩", "☁️", "✨", "🌏", "🎓"] as const;

export interface ProjectMeta {
  slug: string;
  /** Big headline number; the label next to it is translated. */
  metricValue: string;
  tags: string[];
  year: string;
  /** CSS background for the project's cover art. */
  cover: string;
}

/**
 * Placeholder case studies: replace with real work. Each slug needs
 * `src/content/projects/<slug>.<locale>.mdx` and an entry in every dictionary.
 */
export const projects = [
  {
    slug: "ai-support-copilot",
    metricValue: "-62%",
    tags: ["FastAPI", "Vertex AI", "Gmail API", "RAG"],
    year: "2026",
    cover:
      "radial-gradient(circle at 25% 30%, #7b61ff 0%, transparent 50%), radial-gradient(circle at 80% 70%, #00c2ff 0%, transparent 55%), linear-gradient(135deg, #1b1446, #06243f)",
  },
  {
    slug: "retail-analytics",
    metricValue: "40M",
    tags: ["Cloud Run", "Pub/Sub", "BigQuery", "React"],
    year: "2025",
    cover:
      "radial-gradient(circle at 75% 25%, #ff4f8b 0%, transparent 50%), radial-gradient(circle at 20% 80%, #ffb200 0%, transparent 55%), linear-gradient(135deg, #4a0f2e, #3d1d00)",
  },
  {
    slug: "booking-saas",
    metricValue: "99.98%",
    tags: ["MongoDB", "Express", "Next.js", "Stripe"],
    year: "2025",
    cover:
      "radial-gradient(circle at 30% 30%, #00e0a4 0%, transparent 50%), radial-gradient(circle at 70% 75%, #3d7bff 0%, transparent 55%), linear-gradient(135deg, #003b33, #0b1f4d)",
  },
] as const satisfies readonly ProjectMeta[];

export type ProjectSlug = (typeof projects)[number]["slug"];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}
