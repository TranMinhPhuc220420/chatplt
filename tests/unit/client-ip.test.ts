import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clientIp } from "../../src/lib/client-ip.ts";

const h = (init: Record<string, string>) => new Headers(init);

describe("clientIp on Cloudflare Workers", () => {
  it("uses cf-connecting-ip", () => {
    assert.equal(clientIp(h({ "cf-connecting-ip": "203.0.113.7" }), true), "203.0.113.7");
  });

  it("ignores x-forwarded-for and x-real-ip, which the visitor controls", () => {
    const spoofed = h({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4", "x-real-ip": "5.6.7.8" });
    assert.equal(clientIp(spoofed, true), "203.0.113.7");
    assert.equal(clientIp(h({ "x-forwarded-for": "1.2.3.4" }), true), "unknown");
  });
});

describe("clientIp elsewhere (Node, Docker, Vercel)", () => {
  it("does not trust cf-connecting-ip, which only Cloudflare can vouch for", () => {
    assert.equal(clientIp(h({ "cf-connecting-ip": "9.9.9.9" }), false), "unknown");
  });

  it("takes the right-most x-forwarded-for entry, the one the nearest proxy added", () => {
    assert.equal(clientIp(h({ "x-forwarded-for": "1.2.3.4, 198.51.100.2" }), false), "198.51.100.2");
    assert.equal(clientIp(h({ "x-forwarded-for": "198.51.100.2" }), false), "198.51.100.2");
    assert.equal(clientIp(h({ "x-forwarded-for": " , " }), false), "unknown");
  });

  it("falls back to unknown", () => {
    assert.equal(clientIp(h({}), false), "unknown");
  });
});
