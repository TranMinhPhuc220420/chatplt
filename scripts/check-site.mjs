// `npm run check:site`: exits 1 while src/content/site.ts still has template
// placeholders ("Your Name", example.com, …). Run it before a RAG ingest or a
// production deploy. Needs Node 22.18+ (loads the .ts sources directly).
//
// Checks the values a production build would use, so PRODUCTION_URL is covered
// even when NEXT_PUBLIC_SITE_URL is set locally.
process.env.NODE_ENV = "production";

const { site } = await import("../src/content/site.ts");
const { findPlaceholders, formatPlaceholderReport } = await import("../src/content/site-check.ts");

const issues = findPlaceholders(site);
if (issues.length > 0) {
  console.error(formatPlaceholderReport(issues));
  process.exit(1);
}
console.log(`site.ts looks real (url: ${site.url}).`);
