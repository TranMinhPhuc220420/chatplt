import { test as base, expect, type ConsoleMessage, type Page } from "@playwright/test";

/**
 * Extends `page` so every test fails on console errors, uncaught exceptions and
 * hydration mismatches — the regressions that are easiest to miss by eye.
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      const onConsole = (msg: ConsoleMessage) => {
        // A 404 page legitimately logs its own document status; ignore just that.
        const isOwn404 = /status of 404/.test(msg.text()) && msg.location().url === page.url();
        if ((msg.type() === "error" && !isOwn404) || /hydrat/i.test(msg.text())) errors.push(msg.text());
      };
      page.on("console", onConsole);
      page.on("pageerror", (err) => errors.push(err.message));
      await use(errors);
      expect(errors, "console errors").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** A Liquid Glass UI host once its first WebGL frame is drawn (before that: CSS look). */
export const LIQUID = "[data-glass-host][data-glass-ready]";

/** Navigate and wait for the network to settle (glass draws client-side). */
export async function gotoReady(page: Page, url: string) {
  const res = await page.goto(url);
  await page.waitForLoadState("networkidle");
  return res;
}
