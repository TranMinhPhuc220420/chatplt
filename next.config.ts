import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { findPlaceholders, formatPlaceholderReport } from "./src/content/site-check.ts";
import { site } from "./src/content/site.ts";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Self-contained server bundle for Docker / Cloud Run. Ignored by Vercel.
  output: "standalone",
  // Case studies are MDX files imported by app/[lang]/projects/[slug].
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// No remark/rehype plugins: Turbopack only accepts serializable plugin options.
const withMDX = createMDX({});

/**
 * Production builds warn while site.ts still has template placeholders, so fake
 * identity data isn't deployed or ingested by accident. `SITE_CHECK=strict`
 * turns the warning into a build failure.
 */
function checkSiteContent() {
  // Next loads this file more than once per build; report once. Workers inherit the env.
  if (process.env.__SITE_CHECK_DONE) return;
  process.env.__SITE_CHECK_DONE = "1";

  const issues = findPlaceholders(site);
  if (issues.length === 0) return;
  const branch = process.env.WORKERS_CI_BRANCH ? ` (Workers Builds, branch ${process.env.WORKERS_CI_BRANCH})` : "";
  const report = `${formatPlaceholderReport(issues)}\nAbsolute URLs in this build${branch} use ${site.url}.`;
  if (process.env.SITE_CHECK === "strict") throw new Error(report);
  console.warn(`\n⚠ ${report.replaceAll("\n", "\n  ")}\n  Set SITE_CHECK=strict to fail the build instead.\n`);
}

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) checkSiteContent();
  return withMDX(nextConfig);
}
