import { LIQUID, expect, gotoReady, test } from "./fixtures";

test.describe("home", () => {
  test("renders English and Japanese pages without console errors", async ({ page }) => {
    await gotoReady(page, "/en");
    await expect(page).toHaveTitle(/Full-stack Developer/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await gotoReady(page, "/ja");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    await expect(page.getByText("こんにちは、")).toBeVisible();
  });

  test("Chromium gets liquid glass; ?glass=off falls back to CSS", async ({ page }) => {
    await gotoReady(page, "/en");
    await expect(page.locator(LIQUID).first()).toBeAttached();

    // The in-flow ghost copy must not be focusable when the overlay is active.
    await page.keyboard.press("Tab");
    const inGhost = await page.evaluate(() => !!document.activeElement?.closest("[inert]"));
    expect(inGhost).toBe(false);

    await gotoReady(page, "/en?glass=off");
    await page.waitForLoadState("networkidle");
    await expect(page.locator(LIQUID)).toHaveCount(0);
  });

  test("reduced motion renders the static story", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoReady(page, "/en");
    const story = page.locator("#story");
    await story.scrollIntoViewIfNeeded();
    // All three chapters are laid out at once instead of pinned + scrubbed.
    await expect(story.getByText("Start with the feeling.")).toBeVisible();
    await expect(story.getByText("Polish, then ship.")).toBeVisible();
  });
});

test.describe("i18n routing", () => {
  test("redirects / by Accept-Language, and the cookie wins", async ({ request }) => {
    const ja = await request.get("/", { maxRedirects: 0, headers: { "Accept-Language": "ja,en;q=0.5" } });
    expect(ja.status()).toBe(307);
    expect(ja.headers().location).toMatch(/\/ja$/);

    const cookie = await request.get("/projects/booking-saas", {
      maxRedirects: 0,
      headers: { "Accept-Language": "ja", Cookie: "locale=en" },
    });
    expect(cookie.headers().location).toMatch(/\/en\/projects\/booking-saas$/);
  });

  test("language switch keeps the path and persists the choice", async ({ page, context }) => {
    await gotoReady(page, "/en/projects/retail-analytics");
    await page.locator('footer a[hreflang="ja"]').click();
    await expect(page).toHaveURL(/\/ja\/projects\/retail-analytics$/);

    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "locale")?.value).toBe("ja");
  });

  test("unknown paths render a localized 404", async ({ page }) => {
    const res = await gotoReady(page, "/ja/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });
});

test.describe("case studies", () => {
  test("project tile opens the MDX case study", async ({ page, isMobile }) => {
    await gotoReady(page, "/en");
    // Tile glass mounts when scrolled into view (desktop only); wait for that swap,
    // then use a role query, which skips the inert ghost copy kept for layout.
    await page.locator("#projects li").first().scrollIntoViewIfNeeded();
    if (!isMobile) await expect(page.locator(`#projects ${LIQUID}`).first()).toBeAttached();
    await page.getByRole("link", { name: /AI Support Copilot/ }).first().click();
    await expect(page).toHaveURL(/\/en\/projects\/ai-support-copilot$/);
    await expect(page.getByRole("heading", { level: 1, name: "AI Support Copilot" })).toBeVisible();
    await expect(page.locator("article h2").first()).toBeVisible();
  });

  test("unknown slug is a 404", async ({ page }) => {
    const res = await gotoReady(page, "/en/projects/nope");
    expect(res?.status()).toBe(404);
  });

  test("Japanese OG image renders", async ({ request }) => {
    const res = await request.get("/ja/opengraph-image");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
  });
});

test.describe("theme", () => {
  test("dark choice persists across reloads without a flash", async ({ page }) => {
    await gotoReady(page, "/en");
    await page.locator("footer").getByRole("button", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // The boot script sets the attribute before first paint, i.e. before hydration.
    await page.reload({ waitUntil: "commit" });
    await page.waitForSelector("html[data-theme='dark']", { state: "attached" });
    await expect(page.locator("footer").getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.locator("footer").getByRole("button", { name: "Auto" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
  });
});

test.describe("contact form", () => {
  test("validates on the server, then sends (dry run)", async ({ page }) => {
    await gotoReady(page, "/en#contact");
    const form = page.locator("#contact form");

    await form.getByLabel("Email").fill("not-an-email");
    await form.getByRole("button", { name: "Send message" }).click();
    await expect(form.getByText("Please enter your name.")).toBeVisible();
    await expect(form.getByText("Please enter a valid email address.")).toBeVisible();
    await expect(form.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");

    await form.getByLabel("Name").fill("Taro Yamada");
    await form.getByLabel("Email").fill("taro@example.com");
    await form.getByLabel("Message").fill("I'd like to talk about a Next.js project for our team.");
    await form.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("status")).toContainText("Thanks!");
  });
});

test.describe("mobile navigation", () => {
  test("menu opens, links work and Escape closes it", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile-only UI");
    await gotoReady(page, "/en");
    const toggle = page.getByRole("button", { name: "Open menu" });
    await toggle.click();
    const menu = page.locator("#mobile-menu");
    await expect(menu).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
