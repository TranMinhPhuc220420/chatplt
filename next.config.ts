import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { resolveSiteUrl } from "./site-url";

const nextConfig: NextConfig = {
  // Inlined at build time: see site-url.ts for the order it is resolved in.
  env: { SITE_URL: resolveSiteUrl(process.env) },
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

export default withMDX(nextConfig);
