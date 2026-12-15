import type { Browser, Page } from "@playwright/test";
import { expect, gotoReady, test } from "./fixtures";

/** Projects run in parallel against one server: every account needs its own email. */
const uniqueEmail = () => `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
const PASSWORD = "Glass-2026!";

const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const password = (page: Page) => page.getByLabel("Password", { exact: true });

/**
 * On a slow runner the network goes idle long before React has hydrated the
 * form, and a click then is lost (or posts the form natively). The shell asks
 * for the session from an effect, so that request means the page is live.
 */
async function gotoAuth(page: Page, url: string) {
  const hydrated = page.waitForResponse((res) => new URL(res.url()).pathname === "/api/auth/session", {
    timeout: 30_000,
  });
  await gotoReady(page, url);
  await hydrated;
}

/**
 * Tab morphs, server round trips and the chat's session fetch. Headless CI draws
 * the glass in software: every form swap re-rasterises the backdrop of each
 * glass field on the CPU, so a busy runner can stall the page for many seconds.
 */
const SLOW = { timeout: 30_000 };

async function signUp(page: Page, email: string, name = "Ada Lovelace") {
  await gotoAuth(page, "/en/sign-up");
  await field(page, "Name").fill(name);
  await field(page, "Email").fill(email);
  await password(page).fill(PASSWORD);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
}

/** Creates an account with a plain form post: no glass, no sweep, fast. */
async function createAccountWithoutJs(browser: Browser, email: string) {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/en/sign-up");
  await field(page, "Name").fill("Ada Lovelace");
  await field(page, "Email").fill(email);
  await password(page).fill(PASSWORD);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/en\/chat$/);
  await context.close();
}

test.describe("auth", () => {
  test("landing nav links to sign in", async ({ page, isMobile }) => {
    await gotoReady(page, "/en");
    if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/sign-in$/);
    await expect(page.getByRole("heading", { level: 1, name: "Welcome back." })).toBeVisible();
    await expect(page).toHaveTitle(/^Sign in — /);
  });

  test("switching tabs morphs the card without reloading the page", async ({ page }) => {
    test.slow();
    await gotoAuth(page, "/en/sign-in");
    await page.evaluate(() => ((window as unknown as { marker: number }).marker = 1));

    await page.getByRole("radio", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Start asking." })).toBeVisible(SLOW);
    await expect(page).toHaveURL(/\/en\/sign-up$/, SLOW);
    await expect(field(page, "Name")).toBeVisible(SLOW);

    await page.getByRole("link", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/sign-in$/, SLOW);
    await expect(page.getByRole("heading", { level: 1, name: "Welcome back." })).toBeVisible(SLOW);
    // Same document all along: the shell lives in the layout.
    expect(await page.evaluate(() => (window as unknown as { marker?: number }).marker)).toBe(1);
  });

  test("Japanese copy", async ({ page }) => {
    await gotoAuth(page, "/ja/sign-up");
    await expect(page.getByRole("heading", { level: 1, name: "さあ、聞いてみよう。" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  });

  test("validates on the server and shows errors per field", async ({ page }) => {
    await gotoAuth(page, "/en/sign-in");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Please enter a valid email address.")).toBeVisible(SLOW);
    await expect(page.getByText("Please enter your password.")).toBeVisible();
    await expect(field(page, "Email")).toHaveAttribute("aria-invalid", "true");
  });

  test("the password meter rises with the password", async ({ page }) => {
    await gotoAuth(page, "/en/sign-up");
    const meter = page.getByRole("meter");
    await password(page).fill("abc");
    await expect(meter).toHaveAttribute("aria-valuenow", "1", SLOW);
    await password(page).fill("Glass-2026!");
    await expect(meter).toHaveAttribute("aria-valuenow", "4", SLOW);
    // Keyboard, not click: on a CI runner the software-rendered glass can starve
    // requestAnimationFrame, so Playwright's "stable" check never settles.
    const toggle = page.getByRole("button", { name: "Show password" });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(password(page)).toHaveAttribute("type", "text", SLOW);
  });

  test("sign up lands in the chat signed in, and sign out", async ({ page }) => {
    // The sign-in sweep is WebGL: in headless software rendering it takes seconds.
    test.slow();
    await signUp(page, uniqueEmail());
    await expect(page).toHaveURL(/\/en\/chat$/, { timeout: 20_000 });

    const account = page.getByRole("button", { name: "Account" });
    await expect(account).toHaveText("AL", SLOW);
    await account.click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible(SLOW);

    const session = await page.request.get("/api/auth/session");
    expect((await session.json()).user).toBeNull();
  });

  test("rejects a taken email", async ({ page, browser }) => {
    test.slow();
    const email = uniqueEmail();
    await createAccountWithoutJs(browser, email);

    await gotoAuth(page, "/en/sign-up");
    await field(page, "Name").fill("Someone Else");
    await field(page, "Email").fill(email);
    await password(page).fill(PASSWORD);
    await page.getByRole("checkbox", { name: /I agree/ }).check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("An account with this email already exists.", { exact: false })).toBeVisible(SLOW);
    await expect(page).toHaveURL(/\/en\/sign-up$/);
  });

  test("rejects a wrong password", async ({ page, browser }) => {
    test.slow();
    const email = uniqueEmail();
    await createAccountWithoutJs(browser, email);

    await gotoAuth(page, "/en/sign-in");
    await field(page, "Email").fill(email);
    await password(page).fill("not-the-password1");
    await password(page).press("Enter");
    await expect(page.getByText("That email and password don't match an account.")).toBeVisible(SLOW);
    await expect(page).toHaveURL(/\/en\/sign-in$/);
  });

  test("signs in with the right password", async ({ page, browser }) => {
    test.slow();
    const email = uniqueEmail();
    await createAccountWithoutJs(browser, email);

    await gotoAuth(page, "/en/sign-in");
    await field(page, "Email").fill(email);
    await password(page).fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/en\/chat$/, { timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Account" })).toHaveText("AL", SLOW);
  });

  test("works before JavaScript loads (plain form post)", async ({ browser }) => {
    await createAccountWithoutJs(browser, uniqueEmail());
  });

  test("the session API never caches", async ({ request }) => {
    const res = await request.get("/api/auth/session");
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(await res.json()).toMatchObject({ user: null });
  });
});

test.describe("auth accessibility", () => {
  test("content sits in landmarks and fields show a focus ring", async ({ page }) => {
    await gotoAuth(page, "/en/sign-in");
    await expect(page.getByRole("banner").getByRole("link", { name: "Back to site" })).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();

    const email = field(page, "Email");
    await page.keyboard.press("Tab");
    await email.focus();
    // The glass host draws the ring for its input (the kit's box-shadow ring is stripped).
    const host = page.locator("[data-glass-host]:has(> input[type='email'])");
    await expect(host).toHaveCSS("outline-style", "solid");
  });
});

test.describe("auth legal links and toggle", () => {
  test("the terms checkbox links to both documents in a new tab", async ({ page }) => {
    await gotoAuth(page, "/en/sign-up");
    const terms = page.getByRole("link", { name: /^terms/ });
    await expect(terms).toHaveAttribute("href", "/en/terms");
    await expect(terms).toHaveAttribute("target", "_blank");
    await expect(page.getByRole("link", { name: /^privacy policy/ })).toHaveAttribute("href", "/en/privacy");
  });

  test("the password toggle keeps one name and reports its state with aria-pressed", async ({ page }) => {
    await gotoAuth(page, "/en/sign-in");
    const toggle = page.getByRole("button", { name: "Show password" });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-pressed", "true", SLOW);
    await expect(password(page)).toHaveAttribute("type", "text");
  });
});
