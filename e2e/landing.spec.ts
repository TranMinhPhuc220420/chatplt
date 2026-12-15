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

  test("glass draws in WebGL and stays out of the accessibility tree", async ({ page }) => {
    await gotoReady(page, "/en");
    await expect(page.locator(LIQUID).first()).toBeAttached();
    // The canvas is decoration only; the real link inside the glass gets focus.
    await expect(page.locator("[data-glass-host] > canvas").first()).toHaveAttribute("aria-hidden", "true");
    const cta = page.getByRole("link", { name: "View my work" });
    await cta.focus();
    await expect(cta).toBeFocused();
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
  test("project tile opens the MDX case study", async ({ page }) => {
    await gotoReady(page, "/en");
    await page.locator("#projects li").first().scrollIntoViewIfNeeded();
    await expect(page.locator(`#projects ${LIQUID}`).first()).toBeAttached();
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

test.describe("accessibility and layout", () => {
  test("no horizontal scroll at 320px wide", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const url of ["/en", "/ja", "/en/projects/booking-saas", "/ja/does-not-exist"]) {
      await gotoReady(page, url);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, url).toBe(0);
    }
  });

  test("404 has a real title and links somewhere useful", async ({ page }) => {
    await gotoReady(page, "/ja/does-not-exist");
    await expect(page).toHaveTitle(/ページが見つかりません/);
    const suggestions = page.getByRole("navigation", { name: "こちらもどうぞ" });
    await expect(suggestions.getByRole("link")).toHaveCount(4);
    await suggestions.getByRole("link", { name: "ブログ" }).click();
    await expect(page).toHaveURL(/\/ja\/blog$/);

    await gotoReady(page, "/en/nope/deeper");
    await expect(page).toHaveTitle(/Page not found/);
    await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/en");
  });

  test("glass call-to-action links show a keyboard focus ring", async ({ page }) => {
    await gotoReady(page, "/en");
    const cta = page.getByRole("link", { name: "View my work" });
    await expect(cta).toHaveAttribute("data-glass-ready", "");
    // Keyboard modality, so :focus-visible applies to the programmatic focus.
    await page.keyboard.press("Tab");
    await cta.focus();
    // The glass layer strips box-shadow (the kit's ring) once drawn: an outline must remain.
    await expect(cta).toHaveCSS("outline-style", "solid");
    await expect(cta).toHaveCSS("outline-width", "2px");
  });

  test("Escape returns focus to the menu button; a tap outside closes the menu", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile-only UI");
    await gotoReady(page, "/en");
    const toggle = page.getByRole("button", { name: "Open menu" });
    const menu = page.locator("#mobile-menu");
    // The label flips between Open/Close menu; aria-controls is stable.
    const expanded = page.locator('[aria-controls="mobile-menu"]');

    await toggle.click();
    await menu.getByRole("link").first().focus();
    await page.keyboard.press("Escape");
    // Closed is aria-expanded=false at once; the sheet's exit animation (then
    // unmount) can outlast 5 s on CI, so don't wait for it to disappear.
    await expect(expanded).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();

    await toggle.click();
    await expect(menu).toBeVisible();
    await page.mouse.click(10, 600);
    await expect(expanded).toHaveAttribute("aria-expanded", "false");
  });

  test("footer controls are comfortable tap targets on phones", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile-only sizing");
    await gotoReady(page, "/en");
    const footer = page.locator("footer");
    for (const target of [
      footer.getByRole("button", { name: "Dark" }),
      footer.getByRole("link", { name: "Projects" }),
      footer.locator('a[hreflang="ja"]'),
    ]) {
      const box = await target.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
    }
    const menuButton = await page.getByRole("button", { name: "Open menu" }).boundingBox();
    expect(menuButton?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});

test.describe("legal pages", () => {
  test("privacy and terms render in both languages and link to each other", async ({ page }) => {
    await gotoReady(page, "/en/privacy");
    await expect(page).toHaveTitle(/^Privacy policy — /);
    await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
    await expect(page.locator("main time")).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}$/);
    await page.getByRole("main").getByRole("link", { name: "Terms of use" }).click();
    await expect(page).toHaveURL(/\/en\/terms$/);

    await gotoReady(page, "/ja/terms");
    await expect(page.getByRole("heading", { level: 1, name: "利用規約" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("無断転載・複製を禁じます");
  });

  test("the footer links to both documents and the sitemap lists them", async ({ page, request }) => {
    await gotoReady(page, "/en");
    const footer = page.locator("footer");
    await expect(footer.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/en/privacy");
    await expect(footer.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/en/terms");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/ja/privacy");
    expect(sitemap).toContain("/en/terms");
  });
});
