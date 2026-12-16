import { expect, test } from "./fixtures";

/**
 * The e2e build sets no NEXT_PUBLIC_SITE_URL, like a production build that
 * forgot it. Absolute URLs must then fall back to the production URL, never to
 * the machine that built or serves the site.
 */
const LOCAL = /localhost|127\.0\.0\.1|0\.0\.0\.0/;

const PAGES = ["/en", "/ja", "/en/projects/ai-support-copilot", "/ja/blog/mentoring-interns", "/en/blog"];

test.describe("absolute URLs", () => {
  test("sitemap, robots and RSS never point at localhost", async ({ request }) => {
    for (const path of ["/sitemap.xml", "/robots.txt", "/en/blog/rss.xml", "/ja/blog/rss.xml"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const body = await res.text();
      expect(body, path).not.toMatch(LOCAL);
      expect(body, path).toMatch(/https:\/\//);
    }
  });

  for (const path of PAGES) {
    test(`canonical, hreflang and og tags on ${path} are absolute production URLs`, async ({ page }) => {
      await page.goto(path);
      const urls = await page
        .locator(
          'link[rel="canonical"], link[rel="alternate"][hreflang], meta[property="og:url"], meta[property="og:image"], meta[name="twitter:image"]',
        )
        .evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? el.getAttribute("content") ?? ""));

      expect(urls.length, "no URL tags found").toBeGreaterThan(0);
      for (const url of urls) {
        expect(url).toMatch(/^https:\/\//);
        expect(url).not.toMatch(LOCAL);
      }
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`^https://[^/]+${path}$`));
    });
  }
});
