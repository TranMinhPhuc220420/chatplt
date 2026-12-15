import { expect, gotoReady, test } from "./fixtures";

const composer = (page: import("@playwright/test").Page) => page.getByRole("textbox", { name: "Ask anything" });

test.describe("chat", () => {
  test("landing nav links to the chat", async ({ page, isMobile }) => {
    await gotoReady(page, "/en");
    if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "Chat", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/chat$/);
    await expect(page.getByRole("heading", { name: "What can I help you find?" })).toBeVisible();
  });

  test("streams an answer with sources, gets a URL and survives a reload", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    await composer(page).fill("How do refunds work?");
    await composer(page).press("Enter");

    await expect(page).toHaveURL(/\/en\/chat\/[\w-]+$/);
    await expect(page.getByRole("region", { name: "Sources" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Product handbook")).toBeVisible();
    await expect(page.locator("[data-role=assistant]")).toContainText("mock response");

    const history = page.getByRole("navigation", { name: "Chats" });
    const url = page.url();
    await page.reload();
    await expect(page).toHaveURL(url);
    await expect(page.locator("[data-role=user]")).toContainText("How do refunds work?");
    if (await history.isVisible()) await expect(history.getByRole("link", { name: "How do refunds work?" })).toBeVisible();
  });

  test("Enter during IME composition does not send", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    await composer(page).fill("こんにちは");
    // What a Japanese IME fires when Enter confirms the conversion.
    await composer(page).dispatchEvent("keydown", { key: "Enter", isComposing: true, keyCode: 229 });
    await expect(composer(page)).toHaveValue("こんにちは");
    await expect(page).toHaveURL(/\/en\/chat$/);
  });

  test("stop ends generation early", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    // "/slow" holds the mock's retrieval step long enough that a slow runner
    // can't miss the window between send and stop.
    await composer(page).fill("/slow Tell me everything");
    await composer(page).press("Enter");
    const stop = page.getByRole("button", { name: "Stop generating" });
    await stop.click();
    await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Sources" })).toHaveCount(0);
  });

  test("errors show a retry", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    await composer(page).fill("/error please");
    await composer(page).press("Enter");
    const alert = page.getByRole("alert").filter({ hasText: "Something went wrong" });
    await expect(alert).toBeVisible({ timeout: 10_000 });
    await expect(alert.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  test("rename and delete from the sidebar", async ({ page, isMobile }) => {
    await gotoReady(page, "/en/chat");
    await page.getByRole("button", { name: "Summarize the product handbook" }).click();
    await expect(page.getByRole("region", { name: "Sources" })).toBeVisible({ timeout: 20_000 });

    if (isMobile) await page.getByRole("button", { name: "Open sidebar" }).click();
    const history = page.getByRole("navigation", { name: "Chats" });

    await history.getByRole("button", { name: /Options for/ }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    const input = history.getByRole("textbox", { name: "Rename" });
    await input.fill("Handbook summary");
    await input.press("Enter");
    await expect(history.getByRole("link", { name: "Handbook summary" })).toBeVisible();

    await history.getByRole("button", { name: /Options for/ }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    // Confirmed in a glass dialog, not window.confirm.
    const confirm = page.getByRole("dialog", { name: "Delete chat?" });
    await expect(confirm).toContainText("Handbook summary");
    await confirm.getByRole("button", { name: "Delete" }).click();
    await expect(confirm).toBeHidden();
    await expect(history.getByText("Your conversations will appear here.")).toBeVisible();
    await expect(page).toHaveURL(/\/en\/chat$/);
  });

  test("sidebar searches history and never scrolls sideways", async ({ page }) => {
    const now = Date.now();
    const seed = ["Refund policy", "API rate limits", "Quarterly roadmap"].map((title, i) => ({
      id: `seed-${i}`,
      title,
      createdAt: now - i * 1000,
      updatedAt: now - i * 1000,
      messages: [{ id: `m-${i}`, role: "user", parts: [{ type: "text", text: title }] }],
    }));
    await page.addInitScript((list) => localStorage.setItem("chat:conversations:v1", JSON.stringify(list)), seed);
    await gotoReady(page, "/en/chat/seed-0");

    const sidebar = page.locator("#chat-sidebar");
    if (await sidebar.evaluate((el) => (el as HTMLElement).inert)) {
      await page.getByRole("button", { name: "Open sidebar" }).click();
    }
    const history = page.getByRole("navigation", { name: "Chats" });
    await expect(history.getByRole("link")).toHaveCount(3);

    // The glass "…" buttons paint past their box; that must not become a sideways scroll.
    await history.hover();
    await page.mouse.wheel(200, 0);
    expect(await history.evaluate((el) => [getComputedStyle(el).overflowX, el.scrollLeft])).toEqual(["hidden", 0]);

    const search = page.getByRole("searchbox", { name: "Search chats" });
    await search.fill("rate");
    await expect(history.getByRole("link")).toHaveCount(1);
    await expect(history.getByRole("link", { name: "API rate limits" })).toBeVisible();
    await search.fill("nothing here");
    await expect(history.getByText("No chats match “nothing here”.")).toBeVisible();
    await search.press("Escape");
    await expect(search).toHaveValue("");
    await expect(history.getByRole("link")).toHaveCount(3);
  });

  test("unknown conversation id shows a not-found state", async ({ page }) => {
    await gotoReady(page, "/en/chat/does-not-exist");
    await expect(page.getByText("This conversation doesn't exist on this device.")).toBeVisible();
  });

  test("mobile sidebar opens as a drawer and closes on Escape", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile-only UI");
    await gotoReady(page, "/ja/chat");
    const sidebar = page.locator("#chat-sidebar");
    await expect(sidebar).toHaveJSProperty("inert", true);
    await page.getByRole("button", { name: "サイドバーを開く" }).click();
    await expect(sidebar).toHaveJSProperty("inert", false);
    await page.keyboard.press("Escape");
    await expect(sidebar).toHaveJSProperty("inert", true);
  });

  test("API rejects malformed requests", async ({ request }) => {
    const res = await request.post("/api/chat", { data: { messages: "nope" } });
    expect(res.status()).toBe(400);
  });
});
