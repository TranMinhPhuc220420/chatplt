import { expect, test } from "@playwright/test";
import { LOCAL_URL, PRODUCTION_URL, resolveSiteUrl } from "../site-url";

// Pure logic, no browser: canonical/sitemap URLs must never ship as localhost.
test.describe("site URL", () => {
  test("an explicit NEXT_PUBLIC_SITE_URL wins, trimmed to its origin", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://example.dev/", WORKERS_CI: "1" })).toBe("https://example.dev");
  });

  test("Workers Builds without a site URL uses the production Worker URL", () => {
    expect(resolveSiteUrl({ WORKERS_CI: "1" })).toBe(PRODUCTION_URL);
    expect(resolveSiteUrl({ WORKERS_CI: "1", NEXT_PUBLIC_SITE_URL: "  " })).toBe(PRODUCTION_URL);
    expect(PRODUCTION_URL).not.toContain("localhost");
  });

  test("local builds fall back to localhost", () => {
    expect(resolveSiteUrl({})).toBe(LOCAL_URL);
  });

  test("the sitemap lists absolute page URLs", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThan(0);
    for (const loc of locs) expect(loc).toMatch(/^https?:\/\/[^/]+\/(en|ja)(\/|$)/);
    // Against a deployed site, nothing may point back at a developer machine.
    if (process.env.E2E_BASE_URL) expect(xml).not.toContain("localhost");
  });
});
