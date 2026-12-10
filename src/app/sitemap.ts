import type { MetadataRoute } from "next";
import { site } from "@/content/site";

// lastModified is omitted on purpose: `new Date()` is not allowed while
// prerendering with Cache Components, and a one-page site doesn't need it.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url, changeFrequency: "monthly", priority: 1 }];
}
