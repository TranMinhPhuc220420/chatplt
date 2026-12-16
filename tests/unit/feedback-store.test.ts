import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { conversations } from "../../src/lib/chat/store.ts";
import type { ChatMessage } from "../../src/lib/chat/types.ts";

// No localStorage under Node: the store keeps its in-memory copy, which is what is tested.
const msg = (id: string, role: "user" | "assistant"): ChatMessage => ({ id, role, parts: [{ type: "text", text: id }] });

describe("conversation feedback", () => {
  beforeEach(() => conversations.remove("c1"));

  it("stores, changes and clears a rating without bumping updatedAt", () => {
    conversations.save("c1", [msg("u1", "user"), msg("a1", "assistant")], "t");
    const before = conversations.get("c1")!.updatedAt;

    conversations.setFeedback("c1", "a1", "up");
    assert.deepEqual(conversations.get("c1")!.feedback, { a1: "up" });
    conversations.setFeedback("c1", "a1", "down");
    assert.deepEqual(conversations.get("c1")!.feedback, { a1: "down" });
    conversations.setFeedback("c1", "a1", null);
    assert.equal(conversations.get("c1")!.feedback, undefined);
    assert.equal(conversations.get("c1")!.updatedAt, before);
  });

  it("ignores unknown conversations and messages", () => {
    conversations.setFeedback("nope", "a1", "up");
    assert.equal(conversations.get("nope"), undefined);
    conversations.save("c1", [msg("u1", "user"), msg("a1", "assistant")], "t");
    conversations.setFeedback("c1", "zzz", "up");
    assert.equal(conversations.get("c1")!.feedback, undefined);
  });

  it("drops ratings of answers that were regenerated away", () => {
    conversations.save("c1", [msg("u1", "user"), msg("a1", "assistant"), msg("u2", "user"), msg("a2", "assistant")], "t");
    conversations.setFeedback("c1", "a1", "up");
    conversations.setFeedback("c1", "a2", "down");
    conversations.save("c1", [msg("u1", "user"), msg("a1", "assistant"), msg("u2", "user"), msg("a3", "assistant")], "t");
    assert.deepEqual(conversations.get("c1")!.feedback, { a1: "up" });
  });
});
