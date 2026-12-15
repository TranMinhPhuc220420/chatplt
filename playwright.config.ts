import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
// Set E2E_BASE_URL to test a deployed site instead (no local server is started).
// Skip the contact test there: it would send real email.
//   E2E_BASE_URL=https://… npx playwright test --grep-invert "contact form"
const remoteURL = process.env.E2E_BASE_URL?.replace(/\/$/, "");
const baseURL = remoteURL ?? `http://127.0.0.1:${PORT}`;

/**
 * E2E runs against the production build served by the standalone server
 * (the same artifact that ships in the Docker image). Build first:
 *   npm run build && npm run test:e2e
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // CI runners have no GPU: the WebGL glass renders in software there, and every
  // glass interaction (first frame, row menu, dialog) costs ~0.5–3 s. The chat
  // flows took 25–30 s on GitHub runners against 13–19 s on one local core.
  timeout: process.env.CI ? 60_000 : 30_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "off",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile-chromium",
      use: {
        ...devices["Pixel 7"],
        // Pixel 7 is 2.625x: glass then rasterizes ~4x the pixels of desktop, all
        // on the CPU on a GPU-less runner, which stalled mobile pages for minutes.
        // Viewport, touch and user agent stay the phone's; only density drops.
        ...(process.env.CI ? { deviceScaleFactor: 1 } : {}),
      },
    },
  ],
  webServer: remoteURL
    ? undefined
    : {
        command: "node scripts/start-standalone.mjs",
        url: `${baseURL}/en`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
        env: {
          PORT: String(PORT),
          HOSTNAME: "127.0.0.1",
          // Never send real email from tests.
          CONTACT_DRY_RUN: "1",
          // Every test submits from 127.0.0.1; don't let the limiter trip across runs.
          CONTACT_RATE_LIMIT: "1000",
          // Accounts in memory, a fixed signing key, and no limiter tripping across runs.
          AUTH_DEMO: "1",
          AUTH_SECRET: "e2e-only-secret-0123456789abcdef0123456789",
          AUTH_RATE_LIMIT: "1000",
        },
      },
});
