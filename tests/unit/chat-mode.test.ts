// Run with `npm run test:unit` (node --test; Node strips the types).
import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveChatMode } from "../../src/lib/chat/mode.ts";

const backend = { fetch: async () => new Response() };

test("Cloudflare context with the binding proxies to the backend", () => {
  assert.deepEqual(resolveChatMode({ cloudflareEnv: { CHAT_BACKEND: backend } }), { kind: "backend", backend });
});

test("Cloudflare context without the binding fails closed, never the mock", () => {
  assert.deepEqual(resolveChatMode({ cloudflareEnv: {} }), { kind: "misconfigured" });
  assert.deepEqual(resolveChatMode({ cloudflareEnv: { CHAT_MOCK: "0" } }), { kind: "misconfigured" });
  assert.deepEqual(resolveChatMode({ cloudflareEnv: { CHAT_MOCK: "" }, processMock: "true" }), { kind: "misconfigured" });
});

test("no Cloudflare context (next dev, e2e standalone) serves the mock", () => {
  assert.deepEqual(resolveChatMode({ cloudflareEnv: null }), { kind: "mock" });
});

test("CHAT_MOCK=1 forces the mock, even with the binding", () => {
  assert.deepEqual(resolveChatMode({ cloudflareEnv: { CHAT_BACKEND: backend, CHAT_MOCK: "1" } }), { kind: "mock" });
  assert.deepEqual(resolveChatMode({ cloudflareEnv: {}, processMock: "1" }), { kind: "mock" });
  assert.deepEqual(resolveChatMode({ cloudflareEnv: { CHAT_BACKEND: backend }, processMock: " 1 " }), { kind: "mock" });
});
