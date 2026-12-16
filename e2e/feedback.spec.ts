import { expect, gotoReady, test } from "./fixtures";

test.describe("answer feedback", () => {
  test("👍 / 👎 toggle, survive a reload and announce each rating", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    await page.evaluate(() => {
      const w = window as unknown as { __feedback: unknown[] };
      w.__feedback = [];
      window.addEventListener("chat:feedback", (e) => w.__feedback.push((e as CustomEvent).detail));
    });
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
    await expect(down).toHaveAttribute("aria-pressed", "false");
    await expect(answer.getByRole("status")).toHaveText("Thanks for the feedback");

    const events = () => page.evaluate(() => (window as unknown as { __feedback: unknown[] }).__feedback);
    const conversationId = page.url().split("/").pop();
    const messageId = await page.evaluate(
      (id) => JSON.parse(localStorage.getItem("chat:conversations:v1")!).find((c: { id: string }) => c.id === id).messages[1].id,
      conversationId,
    );
    // The model comes from the answer's metadata (the mock reports the picker's choice).
    expect(await events()).toEqual([{ conversationId, messageId, rating: "up", locale: "en", model: expect.any(String) }]);

    // Stored with the conversation.
    await page.reload();
    await expect(up).toHaveAttribute("aria-pressed", "true");

    // Switching, then taking the rating back.
    await down.click();
    await expect(down).toHaveAttribute("aria-pressed", "true");
    await expect(up).toHaveAttribute("aria-pressed", "false");
    await down.click();
    await expect(down).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(up).toHaveAttribute("aria-pressed", "false");
    await expect(down).toHaveAttribute("aria-pressed", "false");
  });

  test("Japanese labels", async ({ page }) => {
    await gotoReady(page, "/ja/chat");
    const composer = page.locator("[data-chat-composer]");
    await composer.fill("返金について教えて");
    await composer.press("Enter");
    const answer = page.locator("[data-role=assistant]");
    await expect(answer.getByRole("button", { name: "良い回答" })).toBeVisible({ timeout: 20_000 });
    await expect(answer.getByRole("button", { name: "良くない回答" })).toBeVisible();
  });

  test("regenerating replaces the answer and drops its rating", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    const composer = page.getByRole("textbox", { name: "Ask anything" });
    await composer.fill("What is RAG?");
    await composer.press("Enter");
    const answer = page.locator("[data-role=assistant]");
    await expect(answer).toContainText("mock response", { timeout: 20_000 });
    await answer.getByRole("button", { name: "Bad response" }).click();
    await answer.getByRole("button", { name: "Regenerate" }).click();
    await expect(answer.getByRole("button", { name: "Bad response" })).toHaveAttribute("aria-pressed", "false", {
      timeout: 20_000,
    });
  });
});
