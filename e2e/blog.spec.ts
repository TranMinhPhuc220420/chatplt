import { expect, gotoReady, test } from "./fixtures";

test.describe("blog", () => {
  test("index lists the featured post and filters by category", async ({ page }) => {
    await gotoReady(page, "/en/blog");
    await expect(page).toHaveTitle(/Blog/);
    await expect(page.getByRole("heading", { level: 1, name: "Blog" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Shipping RAG inside Google Workspace with Gemini and Claude" }),
    ).toBeVisible();

    const grid = page.locator("main ul.grid");
    await expect(grid.locator("li")).toHaveCount(3);

    const cloud = page.getByRole("button", { name: "Cloud", exact: true });
    await cloud.click();
    await expect(cloud).toHaveAttribute("aria-pressed", "true");
    await expect(grid.locator("li")).toHaveCount(1);
    await expect(grid.getByRole("heading", { name: "Taming Cloud Run cold starts for FastAPI" })).toBeVisible();
  });

  test("post renders MDX, dates and related posts", async ({ page }) => {
    await gotoReady(page, "/en/blog");
    await page.getByRole("link", { name: /Taming Cloud Run cold starts/ }).first().click();
    await expect(page).toHaveURL(/\/en\/blog\/cloud-run-cold-starts$/);
    await expect(page.getByRole("heading", { level: 1, name: "Taming Cloud Run cold starts for FastAPI" })).toBeVisible();
    await expect(page.locator("time[datetime='2026-10-08']").first()).toHaveText("October 8, 2026");
    await expect(page.locator("article h2").first()).toBeVisible();
    await expect(page.locator("article pre").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "More from the blog" })).toBeVisible();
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
