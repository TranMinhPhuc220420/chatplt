import createMDX from "@next/mdx";
import type { NextConfig } from "next";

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

export default withMDX(nextConfig);
