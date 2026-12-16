// Run with `npm run test:unit`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const raw = readFileSync(new URL("../../../wrangler.jsonc", import.meta.url), "utf8");
// Line comments only (the file has no block comments and no "//" inside strings).
const config = JSON.parse(raw.replace(/^\s*\/\/.*$/gm, "")) as {
  compatibility_date: string;
  compatibility_flags?: string[];
  services?: { binding: string; service: string }[];
  previews?: { vars?: Record<string, string> };
};

test("request.signal fires on client disconnect, so Stop cancels the backend call", () => {
  const flags = config.compatibility_flags ?? [];
  assert.ok(config.compatibility_date >= "2026-11-17" || flags.includes("enable_request_signal"));
  assert.ok(!flags.includes("disable_request_signal"));
});

test("production binds the backend; public PR previews use the mock", () => {
  assert.ok(config.services?.some((s) => s.binding === "CHAT_BACKEND" && s.service === "chatplt-backend"));
  assert.equal(config.previews?.vars?.CHAT_MOCK, "1");
});
