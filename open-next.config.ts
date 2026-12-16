import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * The site has no revalidation (no ISR, `revalidate`, or on-demand tags), so
 * prerendered pages are served from read-only Workers Static Assets: fastest
 * option and no R2 bucket needed. Switch to the R2 incremental cache if you
 * add revalidation later. See https://opennext.js.org/cloudflare/caching
 */
const config = {
  ...defineCloudflareConfig({
    incrementalCache: staticAssetsIncrementalCache,
  }),
  // OpenNext defaults to `npm run build`, which on Workers Builds (WORKERS_CI=1)
  // runs this OpenNext build again. `--next` makes scripts/build.mjs run plain
  // `next build` (plus its content checks).
  buildCommand: "node scripts/build.mjs --next",
};

export default config;
