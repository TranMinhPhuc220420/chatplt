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

  test("inline citations link to their sources; code is highlighted", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    await composer(page).fill("How do refunds work?");
    await composer(page).press("Enter");
    await expect(page.getByRole("region", { name: "Sources" })).toBeVisible({ timeout: 20_000 });

    const answer = page.locator("[data-role=assistant]");
    // The mock cites [1][2] and [3]; each becomes a chip named after its source.
    await expect(answer.getByRole("link", { name: "Source 1: Product handbook" })).toBeVisible();
    await expect(answer.getByRole("link", { name: "Source 3: Support FAQ" })).toBeVisible();
    await expect(answer.locator("[data-citation]")).toHaveCount(3);
    await expect(answer.getByText("[1]")).toHaveCount(0);

    await answer.getByRole("link", { name: "Source 2: API guidelines" }).click();
    const chip = answer.locator("[data-source='2']");
    await expect(chip).toBeFocused();
    await expect(chip).toHaveAttribute("data-active", "true");
    await expect(page).toHaveURL(/\/en\/chat\/[\w-]+$/);

    // Fenced code gets token colours, and copying still yields the plain source.
    const code = answer.locator("pre code");
    await expect(code.locator("span").first()).toBeVisible();
    await expect(code.getByText("async", { exact: true })).toHaveClass(/text-/);
    await expect(code).toContainText("docs = await retriever.search(req.last_user_text, k=5)");
  });

  test("editing a sent message replaces it and regenerates", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    await composer(page).fill("How do refunds work?");
    await composer(page).press("Enter");
    await expect(page.getByRole("region", { name: "Sources" })).toBeVisible({ timeout: 20_000 });

    const user = page.locator("[data-role=user]");
    const edit = user.getByRole("button", { name: "Edit message" });
    await edit.click();
    const editor = page.getByRole("textbox", { name: "Edit your message" });
    await expect(editor).toHaveValue("How do refunds work?");
    // Esc cancels and gives focus back to the Edit button.
    await editor.press("Escape");
    await expect(editor).toBeHidden();
    await expect(edit).toBeFocused();

    await edit.click();
    await editor.fill("What about shipping?");
    // Enter that confirms an IME conversion must not save.
    await editor.dispatchEvent("keydown", { key: "Enter", isComposing: true, keyCode: 229 });
    await expect(editor).toBeVisible();
    await editor.press("Enter");

    await expect(editor).toBeHidden();
    await expect(user).toHaveCount(1);
    await expect(user).toContainText("What about shipping?");
    const answer = page.locator("[data-role=assistant]");
    await expect(answer).toHaveCount(1);
    await expect(answer).toContainText("What about shipping?", { timeout: 20_000 });
    await expect(page.getByRole("region", { name: "Sources" })).toBeVisible({ timeout: 20_000 });

    // The edit is what gets saved.
    await page.reload();
    await expect(page.locator("[data-role=user]")).toContainText("What about shipping?");
  });

  test("scrolling up stops auto-follow and shows a jump to latest", async ({ page }) => {
    const long = Array.from({ length: 12 }, (_, i) => `Paragraph ${i + 1}. ${"Lorem ipsum dolor sit amet. ".repeat(12)}`).join("\n\n");
    const now = Date.now();
    const messages = Array.from({ length: 6 }, (_, i) => [
      { id: `u-${i}`, role: "user", parts: [{ type: "text", text: `Question ${i + 1}` }] },
      { id: `a-${i}`, role: "assistant", parts: [{ type: "text", text: long }] },
    ]).flat();
    const seed = [{ id: "long-thread", title: "Long thread", createdAt: now, updatedAt: now, messages }];
    await page.addInitScript((list) => {
      if (!localStorage.getItem("chat:conversations:v1")) localStorage.setItem("chat:conversations:v1", JSON.stringify(list));
    }, seed);
    await gotoReady(page, "/en/chat/long-thread");

    const scroller = page.locator("[data-chat-scroller]");
    const distance = () => scroller.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
    const jump = page.getByRole("button", { name: "Scroll to latest message" });
    // Opens at the latest message, with no jump button. (The first evaluate can
    // wait seconds for the main thread while the glass draws in software on CI.)
    await expect.poll(distance, { timeout: 15_000 }).toBeLessThan(8);
    await expect(jump).toHaveCount(0);

    await composer(page).fill("One more question");
    await composer(page).press("Enter");
    // Scroll up while the answer streams: the thread must stay where the reader is.
    await scroller.evaluate((el) => {
      el.dispatchEvent(new WheelEvent("wheel", { deltaY: -400, bubbles: true }));
      el.scrollTop = 0;
    });
    await expect(jump).toBeVisible();
    await expect(page.getByRole("region", { name: "Sources" })).toBeVisible({ timeout: 20_000 });
    expect(await scroller.evaluate((el) => el.scrollTop)).toBeLessThan(50);
    await expect(page.locator("[data-unseen]")).toBeVisible();

    await jump.click();
    await expect.poll(distance, { timeout: 15_000 }).toBeLessThan(8);
    await expect(jump).toHaveCount(0);
  });
});

test.describe("chat shell", () => {
  type Seed = { id: string; title: string; ageMs?: number; pinned?: boolean };
  /** Put conversations in localStorage before the app loads. */
  const seedHistory = (page: import("@playwright/test").Page, items: Seed[]) => {
    const now = Date.now();
    const list = items.map(({ id, title, ageMs = 0, pinned }, i) => ({
      id,
      title,
      pinned,
      createdAt: now - (ageMs || i * 1000),
      updatedAt: now - (ageMs || i * 1000),
      messages: [
        { id: `${id}-u`, role: "user", parts: [{ type: "text", text: title }] },
        {
          id: `${id}-a`,
          role: "assistant",
          parts: [
            { type: "text", text: `About **${title}**.` },
            { type: "source-url", sourceId: "s1", url: "https://example.com/doc", title: "Example doc" },
          ],
        },
      ],
    }));
    return page.addInitScript((data) => {
      // Only seed once: later navigations in the test keep what the app saved.
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("chat:conversations:v1", JSON.stringify(data));
        sessionStorage.setItem("seeded", "1");
      }
    }, list);
  };

  const openSidebar = async (page: import("@playwright/test").Page) => {
    if (await page.locator("#chat-sidebar").evaluate((el) => (el as HTMLElement).inert)) {
      await page.getByRole("button", { name: "Open sidebar" }).click();
    }
    return page.getByRole("navigation", { name: "Chats" });
  };

  /** Open a chat's "…" menu. On desktop it shows on hover, as for a mouse. */
  const openRowMenu = async (page: import("@playwright/test").Page, title: string) => {
    const history = await openSidebar(page);
    await history.getByRole("listitem").filter({ hasText: title }).hover();
    await history.getByRole("button", { name: `Options for ${title}` }).click();
    return history;
  };

  test("keyboard shortcuts: help, search, focus, new chat", async ({ page }) => {
    await seedHistory(page, [
      { id: "seed-0", title: "Refund policy" },
      { id: "seed-1", title: "API rate limits" },
    ]);
    await gotoReady(page, "/en/chat/seed-0");
    // The thread renders once the app has hydrated, and its shortcuts with it.
    await expect(page.locator("[data-role=user]")).toBeVisible();

    await page.keyboard.press("Control+/");
    const help = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(help).toBeVisible();
    await expect(help).toContainText("Search chats");
    await expect(help).toContainText("Ctrl+K");
    await page.keyboard.press("Escape");
    await expect(help).toBeHidden();

    // Ctrl+K opens the sidebar (the drawer on phones) and focuses the search.
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("searchbox", { name: "Search chats" })).toBeFocused();

    // "/" focuses the composer, but types normally inside another field.
    await page.keyboard.type("/");
    await expect(page.getByRole("searchbox", { name: "Search chats" })).toHaveValue("/");
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press("/");
    await expect(composer(page)).toBeFocused();
    await expect(composer(page)).toHaveValue("");

    await page.keyboard.press("Control+Shift+O");
    await expect(page).toHaveURL(/\/en\/chat$/);
    await expect(page.getByRole("heading", { name: "What can I help you find?" })).toBeVisible();
  });

  test("Esc stops generating", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    // "/slow" holds the mock's retrieval step, so Esc always lands mid-stream.
    await composer(page).fill("/slow Tell me everything");
    await composer(page).press("Enter");
    await expect(page.getByRole("button", { name: "Stop generating" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Sources" })).toHaveCount(0);
  });

  test("files can be dropped on the chat or pasted, with the same validation", async ({ page }) => {
    await gotoReady(page, "/en/chat");
    const files = await page.evaluateHandle(() => {
      const dt = new DataTransfer();
      dt.items.add(new File(["# Notes"], "notes.md"));
      dt.items.add(new File(["png"], "photo.png", { type: "image/png" }));
      return dt;
    });
    const main = page.locator("main");
    const overlay = page.locator("[data-chat-dropzone]");
    await expect(overlay).toBeHidden();
    await main.dispatchEvent("dragenter", { dataTransfer: files });
    await expect(overlay).toBeVisible();
    await expect(overlay).toContainText("Drop files to attach");
    await main.dispatchEvent("drop", { dataTransfer: files });
    await expect(overlay).toBeHidden();
    await expect(page.getByRole("button", { name: "Remove notes.md" })).toBeVisible();
    await expect(page.getByText("photo.png was skipped")).toBeVisible();

    await composer(page).evaluate((el) => {
      const dt = new DataTransfer();
      dt.items.add(new File(["hello"], "pasted.txt", { type: "text/plain" }));
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    });
    await expect(page.getByRole("button", { name: "Remove pasted.txt" })).toBeVisible();
    await expect(composer(page)).toHaveValue("");
  });

  // Three tests rather than one: each glass row menu costs seconds on a CI
  // runner without a GPU, and together they outran the mobile time limit.
  const seedThree = (page: import("@playwright/test").Page) =>
    seedHistory(page, [
      { id: "seed-0", title: "Refund policy" },
      { id: "seed-1", title: "API rate limits" },
      { id: "seed-2", title: "Quarterly roadmap" },
    ]);

  test("pin and unpin a chat from its sidebar menu; pins persist", async ({ page }) => {
    await seedThree(page);
    await gotoReady(page, "/en/chat/seed-0");
    let history = await openRowMenu(page, "Quarterly roadmap");
    await page.getByRole("menuitem", { name: "Pin" }).click();
    await expect(history.getByRole("heading", { name: "Pinned" })).toBeVisible();
    await expect(history.getByRole("link").first()).toHaveText("Quarterly roadmap");

    // Pins live in the stored history.
    await page.reload();
    await page.waitForLoadState("networkidle");
    history = await openSidebar(page);
    await expect(history.getByRole("link").first()).toHaveText("Quarterly roadmap");

    history = await openRowMenu(page, "Quarterly roadmap");
    await page.getByRole("menuitem", { name: "Unpin" }).click();
    await expect(history.getByRole("heading", { name: "Pinned" })).toHaveCount(0);
  });

  test("copy a chat's link from its sidebar menu", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await seedThree(page);
    await gotoReady(page, "/en/chat/seed-0");
    await openRowMenu(page, "Quarterly roadmap");
    await page.getByRole("menuitem", { name: "Copy link" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Link copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/en\/chat\/seed-2$/);
  });

  test("export a chat as Markdown from its sidebar menu", async ({ page }) => {
    await seedThree(page);
    await gotoReady(page, "/en/chat/seed-0");
    await openRowMenu(page, "Quarterly roadmap");
    const download = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Export as Markdown" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("Quarterly-roadmap.md");
    const text = await (await import("node:fs/promises")).readFile((await file.path())!, "utf8");
    expect(text).toContain("# Quarterly roadmap");
    expect(text).toContain("### You");
    expect(text).toContain("About **Quarterly roadmap**.");
    expect(text).toContain("1. [Example doc](https://example.com/doc)");
  });

  test("the open chat is scrolled into view in a long history", async ({ page }) => {
    const items = Array.from({ length: 40 }, (_, i) => ({ id: `seed-${i}`, title: `Conversation ${i}`, ageMs: (i + 1) * 3_600_000 * 6 }));
    await seedHistory(page, items);
    await gotoReady(page, "/en/chat/seed-39");
    const history = await openSidebar(page);
    await expect(history.locator('[aria-current="page"]')).toHaveText("Conversation 39");
    await expect(history.locator('[aria-current="page"]')).toBeInViewport();
    // Opening an old chat doesn't move it to the top of the history.
    await expect(history.getByRole("link").first()).toHaveText("Conversation 0");
  });
});
