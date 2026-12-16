import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_PROMPT_CHARS, chatPromptHref, readPromptParam, withoutPromptParam } from "../../src/lib/chat/prompt-link.ts";

describe("chat prompt links", () => {
  it("round-trips any text, Japanese and symbols included", () => {
    for (const text of ["Tell me about “AI Support Copilot”.", "「予約SaaS」について教えて", "a&b=c?#d + e%"]) {
      const href = chatPromptHref("ja", text);
      assert.ok(href.startsWith("/ja/chat?q="), href);
      assert.equal(readPromptParam(new URL(href, "https://x.test").search), text);
    }
  });

  it("treats a missing or blank q as no prefill", () => {
    assert.equal(readPromptParam(""), null);
    assert.equal(readPromptParam("?q="), null);
    assert.equal(readPromptParam("?q=%20%20"), null);
    assert.equal(readPromptParam("?other=1"), null);
  });

  it("caps the prefill length", () => {
    const long = "x".repeat(MAX_PROMPT_CHARS + 50);
    assert.equal(readPromptParam(`?q=${long}`)?.length, MAX_PROMPT_CHARS);
    assert.equal(readPromptParam(new URL(chatPromptHref("en", long), "https://x.test").search)?.length, MAX_PROMPT_CHARS);
  });

  it("strips only q from the URL", () => {
    assert.equal(withoutPromptParam(new URL("https://x.test/en/chat?q=hi")), "/en/chat");
    assert.equal(withoutPromptParam(new URL("https://x.test/en/chat?q=hi&utm=a#top")), "/en/chat?utm=a#top");
  });
});
