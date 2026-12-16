import { expect, gotoReady, test } from "./fixtures";

test.describe("ask about this page", () => {
  test("a case study question opens the chat with it prefilled, unsent", async ({ page }) => {
    await gotoReady(page, "/en/projects/ai-support-copilot");
    const section = page.getByRole("region", { name: "Ask about this project" });
    const links = section.getByRole("link");
    await expect(links).toHaveCount(4); // three questions + "ask your own"
    const first = links.first();
    const question = (await first.innerText()).replace(/\s*›\s*$/, "").trim();
    expect(question).toContain("“");

    await first.click();
    await expect(page).toHaveURL(/\/en\/chat$/); // `q` is dropped once read
    const composer = page.getByRole("textbox", { name: "Ask anything" });
    await expect(composer).toHaveValue(question);
    await expect(composer).toBeFocused();
    // Never sent on the reader's behalf.
    await expect(page.locator("[data-role=user]")).toHaveCount(0);
  });

  test("blog posts offer questions in Japanese", async ({ page }) => {
    await gotoReady(page, "/ja/blog/rag-gemini-claude-workspace");
    const section = page.getByRole("region", { name: "この記事について質問する" });
    await expect(section).toBeVisible();
    const href = await section.getByRole("link").first().getAttribute("href");
    expect(href).toMatch(/^\/ja\/chat\?q=/);
    expect(decodeURIComponent(href!.split("q=")[1])).toContain("要約");
  });

  test("an overlong or empty ?q= is trimmed or ignored", async ({ page }) => {
    await gotoReady(page, `/en/chat?q=${"a".repeat(800)}`);
    const composer = page.getByRole("textbox", { name: "Ask anything" });
    await expect(composer).toHaveValue("a".repeat(500));
    await gotoReady(page, "/en/chat?q=%20%20");
    await expect(composer).toHaveValue("");
  });
});

test.describe("answer feedback", () => {
  test("rate an answer, keep it after a reload, clear it again", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    const composer = page.getByRole("textbox", { name: "Ask anything" });
    await composer.fill("How do refunds work?");
    await composer.press("Enter");
    const answer = page.locator("[data-role=assistant]");
    await expect(answer).toContainText("mock response", { timeout: 20_000 });

    const up = answer.getByRole("button", { name: "Good response" });
    const down = answer.getByRole("button", { name: "Bad response" });
    await expect(up).toHaveAttribute("aria-pressed", "false");
    await up.click();
    await expect(up).toHaveAttribute("aria-pressed", "true");
    // One rating at a time.
    await down.click();
    await expect(down).toHaveAttribute("aria-pressed", "true");
    await expect(up).toHaveAttribute("aria-pressed", "false");

    await page.reload();
    await expect(page.locator("[data-role=assistant]").getByRole("button", { name: "Bad response" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.locator("[data-role=assistant]").getByRole("button", { name: "Bad response" }).click();
    await expect(page.locator("[data-role=assistant]").getByRole("button", { name: "Bad response" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
