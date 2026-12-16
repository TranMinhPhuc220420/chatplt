import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveSiteUrl } from "../../src/content/site-url.ts";

const PRODUCTION = "https://phuc.dev";

describe("resolveSiteUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL and drops a trailing slash", () => {
    assert.equal(
      resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://example.org/", NODE_ENV: "production" }, PRODUCTION),
      "https://example.org",
    );
  });

  it("ignores an empty or invalid NEXT_PUBLIC_SITE_URL", () => {
    assert.equal(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "", NODE_ENV: "production" }, PRODUCTION), PRODUCTION);
    assert.equal(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "not a url", NODE_ENV: "production" }, PRODUCTION), PRODUCTION);
    assert.equal(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "ftp://x.org", NODE_ENV: "production" }, PRODUCTION), PRODUCTION);
  });

  it("uses Vercel's production host on Vercel builds", () => {
    assert.equal(
      resolveSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "chatplt.vercel.app", NODE_ENV: "production" }, PRODUCTION),
      "https://chatplt.vercel.app",
    );
  });

  it("uses localhost only outside production", () => {
    assert.equal(resolveSiteUrl({ NODE_ENV: "development" }, PRODUCTION), "http://localhost:3000");
    assert.equal(resolveSiteUrl({}, PRODUCTION), "http://localhost:3000");
  });

  it("falls back to the production URL on any production build, preview branches included", () => {
    assert.equal(resolveSiteUrl({ NODE_ENV: "production" }, PRODUCTION), PRODUCTION);
    // Workers Builds sets this on every branch; it must not change the answer.
    const previewBuild = { NODE_ENV: "production", WORKERS_CI: "1", WORKERS_CI_BRANCH: "feature-x" };
    assert.equal(resolveSiteUrl(previewBuild, PRODUCTION), PRODUCTION);
  });

  it("never returns localhost for a production build, even when told to", () => {
    assert.equal(
      resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000", NODE_ENV: "production" }, PRODUCTION),
      PRODUCTION,
    );
  });
});
