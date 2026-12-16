import { expect, gotoReady, test } from "./fixtures";

const composer = (page: import("@playwright/test").Page) => page.locator("[data-chat-composer]");

test.describe("ask about this page", () => {
  test("case study button opens the chat with the question typed, and it can be sent", async ({ page }) => {
    await gotoReady(page, "/en/projects/ai-support-copilot");
    const title = (await page.getByRole("heading", { level: 1 }).textContent())!.trim();
    const box = page.getByRole("region", { name: "Ask the assistant" });
    await box.getByRole("link", { name: "Ask about this project" }).click();

    // The question is typed, not sent, and `q` is gone from the address bar.
    await expect(page).toHaveURL(/\/en\/chat$/);
    await expect(composer(page)).toHaveValue(`Tell me about the “${title}” project.`);
    await expect(composer(page)).toBeFocused();
    await expect(page.locator("[data-role=user]")).toHaveCount(0);

    await composer(page).press("Enter");
    await expect(page).toHaveURL(/\/en\/chat\/[\w-]+$/);
    await expect(page.locator("[data-role=user]")).toContainText(title);
    await expect(page.locator("[data-role=assistant]")).toContainText("mock response", { timeout: 20_000 });
  });

  test("a suggested question is typed as written", async ({ page }) => {
    await gotoReady(page, "/en/projects/booking-saas");
    const question = page.getByRole("list", { name: "Suggested questions" }).getByRole("link").nth(1);
    const text = (await question.textContent())!.trim();
    expect(text).toContain("How was");
    await question.click();
    await expect(page).toHaveURL(/\/en\/chat$/);
    await expect(composer(page)).toHaveValue(text);
  });

  test("Japanese article: the button and the question are in Japanese", async ({ page }) => {
    await gotoReady(page, "/ja/blog/mentoring-interns");
    const title = (await page.getByRole("heading", { level: 1 }).textContent())!.trim();
    const box = page.getByRole("region", { name: "アシスタントに質問" });
    await expect(box.getByRole("list", { name: "質問の例" }).getByRole("link")).toHaveCount(3);
    await box.getByRole("link", { name: "この記事について質問する" }).click();

    await expect(page).toHaveURL(/\/ja\/chat$/);
    await expect(composer(page)).toHaveValue(`記事「${title}」の要点を箇条書きでまとめてください。`);
  });

  test("a new chat drops the prefill; an open conversation ignores q", async ({ page }) => {
    await gotoReady(page, "/en/chat?q=Hello%20there");
    await expect(composer(page)).toHaveValue("Hello there");
    await page.keyboard.press("ControlOrMeta+Shift+O");
    await expect(composer(page)).toHaveValue("");

    await composer(page).fill("First question");
    await composer(page).press("Enter");
    await expect(page.locator("[data-role=assistant]")).toContainText("mock response", { timeout: 20_000 });
    const url = page.url();
    await gotoReady(page, `${url}?q=Ignored`);
    await expect(page.locator("[data-role=user]")).toContainText("First question");
    await expect(composer(page)).toHaveValue("");
    await expect(page).toHaveURL(url);
  });
});
