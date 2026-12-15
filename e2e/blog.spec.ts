import { expect, gotoReady, test } from "./fixtures";

test.describe("blog", () => {
  test("index shows the hero, featured post and topic filters", async ({ page }) => {
    await gotoReady(page, "/en/blog");
    await expect(page).toHaveTitle(/Blog/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Ideas, shipped.");
    await expect(
      page.getByRole("heading", { name: "Shipping RAG inside Google Workspace with Gemini and Claude" }).first(),
    ).toBeVisible();

    const grid = page.locator("#articles ul.grid");
    await expect(grid.locator(":scope > li")).toHaveCount(4);

    const cloud = page.getByRole("button", { name: "Cloud", exact: true });
    await cloud.click();
    await expect(cloud).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/#topic-cloud$/);
    await expect(grid.locator(":scope > li")).toHaveCount(1);
    await expect(grid.getByRole("heading", { name: "Taming Cloud Run cold starts for FastAPI" })).toBeVisible();
  });

  test("topic cards and search narrow the grid", async ({ page }) => {
    await gotoReady(page, "/en/blog");
    await page.locator('a[href="#topic-engineering"]').click();
    await expect(page.getByRole("button", { name: "Engineering", exact: true })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: "All", exact: true }).click();
    const grid = page.locator("#articles ul.grid");
    await page.getByRole("searchbox").fill("gemini");
    await expect(grid.locator(":scope > li")).toHaveCount(1);
    await expect(page.locator("#articles").getByRole("status")).toHaveText("1 article");

    await page.getByRole("searchbox").fill("no-such-topic");
    await expect(page.getByText("No articles match your search.")).toBeVisible();
    await page.getByRole("button", { name: "Show all articles" }).click();
    await expect(grid.locator(":scope > li")).toHaveCount(4);
  });

  test("post renders takeaways, MDX, table of contents and related posts", async ({ page, isMobile }) => {
    await gotoReady(page, "/en/blog");
    await page.locator("#articles").getByRole("link", { name: /Taming Cloud Run cold starts/ }).click();
    await expect(page).toHaveURL(/\/en\/blog\/cloud-run-cold-starts$/);
    await expect(page.getByRole("heading", { level: 1, name: "Taming Cloud Run cold starts for FastAPI" })).toBeVisible();
    await expect(page.locator("time[datetime='2026-10-08']").first()).toHaveText("October 8, 2026");
    await expect(page.getByRole("region", { name: "Key takeaways" }).locator("li")).toHaveCount(3);
    await expect(page.locator("#article-body h2").first()).toHaveAttribute("id", "1-measure-the-cold-path-on-its-own");
    await expect(page.locator("#article-body pre").first()).toBeVisible();
    await expect(page.locator("#article-body aside").first()).toBeVisible(); // <Callout>

    if (isMobile) {
      await page.locator("summary", { hasText: "On this page" }).click();
      await page.locator("details").getByRole("link", { name: /Turn on startup CPU boost/ }).click();
    } else {
      await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: /Turn on startup CPU boost/ }).click();
    }
    await expect(page).toHaveURL(/#3-turn-on-startup-cpu-boost$/);

    await expect(page.getByRole("heading", { name: "Keep reading" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "About the author" })).toBeVisible();
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  });

  test("Japanese post uses Japanese dates and keeps the path on language switch", async ({ page }) => {
    await gotoReady(page, "/ja/blog/mentoring-interns");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    await expect(page.locator("time[datetime='2026-06-30']").first()).toHaveText("2026年6月30日");
    await page.locator('footer a[hreflang="en"]').click();
    await expect(page).toHaveURL(/\/en\/blog\/mentoring-interns$/);
  });

  test("unknown slug is a 404", async ({ page }) => {
    const res = await gotoReady(page, "/en/blog/nope");
    expect(res?.status()).toBe(404);
  });

  test("RSS feed and sitemap include posts", async ({ request }) => {
    const rss = await request.get("/ja/blog/rss.xml");
    expect(rss.status()).toBe(200);
    expect(rss.headers()["content-type"]).toContain("application/rss+xml");
    expect(await rss.text()).toContain("/ja/blog/rag-gemini-claude-workspace");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/en/blog/typed-apis-fastapi-nextjs");
  });

  test("nav links to the blog", async ({ page, isMobile }) => {
    await gotoReady(page, "/en");
    if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Blog" }).or(
      page.locator("#mobile-menu").getByRole("link", { name: "Blog" }),
    ).first().click();
    await expect(page).toHaveURL(/\/en\/blog$/);
  });
});

test.describe("blog accessibility", () => {
  test("section anchors are keyboard reachable and localized", async ({ page }) => {
    await gotoReady(page, "/ja/blog/cloud-run-cold-starts");
    const anchors = page.locator("article h2 > a[href^='#']");
    await expect(anchors.first()).toHaveAttribute("aria-label", "このセクションへのリンク");
    await expect(anchors.first()).not.toHaveAttribute("tabindex", "-1");
    await anchors.first().focus();
    await expect(anchors.first()).toBeFocused();
    await expect(anchors.first()).toHaveCSS("opacity", /^(1|0\.6)$/);
  });

  test("small grey text on cards meets 4.5:1", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await gotoReady(page, "/en/blog");
    // Reading time in the grid uses the tertiary ink.
    const color = await page
      .locator("#main a[href$='/blog/mentoring-interns'] span.text-ink-tertiary")
      .first()
      .evaluate((el) => getComputedStyle(el).color);
    expect(color).toBe("rgb(115, 115, 120)");
  });
});
