import { test, expect, type Page } from "@playwright/test";

/** Flip and rate cards until the session summary appears. */
async function finishSession(page: Page, rating = "記住了") {
  const card = page.locator(".perspective");
  const summary = page.getByTestId("session-motivation");
  for (let i = 0; i < 50; i++) {
    if (await summary.isVisible()) return;
    await expect(card).toBeVisible({ timeout: 5000 });
    await card.click();
    const btn = page.getByRole("button", { name: rating });
    await expect(btn).toBeVisible();
    await btn.click();
    await page.waitForTimeout(300);
  }
  await expect(summary).toBeVisible();
}

async function completeRandomSession(page: Page, datasetName: string) {
  await page.goto("/");
  await page.getByRole("heading", { name: datasetName }).click();
  await page.getByText("隨機複習（全部卡片）").click();
  await finishSession(page);
}

test.describe("Motivation features", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("home shows the today card with an empty streak and goal", async ({ page }) => {
    const card = page.getByTestId("today-card");
    await expect(card).toBeVisible();
    await expect(page.getByTestId("streak-label")).toHaveText("今天開始累積連續天數");
    await expect(page.getByTestId("daily-goal-progress")).toHaveText("0 / 20 張");
    await expect(page.getByTestId("start-today")).toBeEnabled();
    await expect(page.getByTestId("start-weak")).toHaveCount(0);
  });

  test("finishing a session updates the summary, streak and daily goal", async ({ page }) => {
    await completeRandomSession(page, "Test 詞彙");

    await expect(page.getByText("學習完成！")).toBeVisible({ timeout: 5000 });
    const motivation = page.getByTestId("session-motivation");
    await expect(motivation).toBeVisible();
    await expect(motivation).toContainText("🔥 1 天");
    await expect(motivation).toContainText("3 / 20");
    await expect(page.getByTestId("mastery-change")).toContainText("0% → 0%");

    await page.getByRole("button", { name: "回首頁" }).click();
    await expect(page.getByTestId("streak-label")).toHaveText("連續 1 天");
    await expect(page.getByTestId("daily-goal-progress")).toHaveText("3 / 20 張");
  });

  test("reaching the daily goal is celebrated on the summary", async ({ page }) => {
    await page.getByRole("button", { name: "設定" }).click();
    await page.getByRole("radio", { name: "10 張" }).click();

    // Three fixture datasets × 3 cards = 9 reviews, one short of the goal
    await completeRandomSession(page, "Test 詞彙");
    await completeRandomSession(page, "Test 文法");
    await completeRandomSession(page, "Test 綜合");
    await page.goto("/");
    await expect(page.getByTestId("daily-goal-progress")).toHaveText("9 / 10 張");

    await completeRandomSession(page, "Test 詞彙");
    await expect(page.getByText("今日目標達成！")).toBeVisible({ timeout: 5000 });
    await page.getByRole("button", { name: "回首頁" }).click();
    await expect(page.getByTestId("daily-goal-progress")).toContainText("✓ 已達成");
  });

  test("today review starts a chained session across datasets", async ({ page }) => {
    // Built-in datasets are also present, so only assert the chain exists
    await page.getByTestId("start-today").click();
    await expect(page).toHaveURL(/\/study\/[^/]+\/session$/);
    await expect(page.getByTestId("flow-label")).toContainText("今日複習");
    await expect(page.getByTestId("flow-label")).toContainText(/還有 \d+ 個學習集/);
    await expect(page.locator(".perspective")).toBeVisible();
  });

  test("failed cards surface as a weak-spot review that chains across datasets", async ({ page }) => {
    // Fail the first card once in two datasets (it requeues), then pass everything
    const failFirstCard = async (datasetName: string) => {
      await page.goto("/");
      await page.getByRole("heading", { name: datasetName }).click();
      await page.getByText("隨機複習（全部卡片）").click();
      const card = page.locator(".perspective");
      await expect(card).toBeVisible();
      await card.click();
      await page.getByRole("button", { name: "不會" }).click();
      await page.waitForTimeout(300);
      await finishSession(page);
    };
    await failFirstCard("Test 詞彙");
    await failFirstCard("Test 文法");
    await page.getByRole("button", { name: "回首頁" }).click();

    // Ease factor dropped below the threshold after an "again" rating
    const weakBtn = page.getByTestId("start-weak");
    await expect(weakBtn).toContainText("最弱的 2 張");
    await weakBtn.click();
    await expect(page.getByTestId("flow-label")).toContainText("弱點複習");
    await expect(page.getByTestId("flow-label")).toContainText("還有 1 個學習集");
    await expect(page.locator("text=/^0 \\/ 1$/")).toBeVisible();

    // Finish the single card and continue to the next dataset from the summary
    await finishSession(page);
    await page.getByRole("button", { name: /下一個學習集/ }).click();
    await expect(page.getByTestId("flow-label")).toContainText("弱點複習");
    await expect(page.getByTestId("flow-label")).not.toContainText("還有");
    await expect(page.locator("text=/^0 \\/ 1$/")).toBeVisible();
  });

  test("stats page shows the heatmap and per-dataset mastery", async ({ page }) => {
    await completeRandomSession(page, "Test 詞彙");
    await page.goto("/");
    await page.getByRole("button", { name: "學習紀錄 →" }).click();
    await expect(page).toHaveURL(/\/stats$/);
    await expect(page.getByTestId("activity-heatmap")).toBeVisible();
    await expect(page.getByText("連續天數", { exact: true })).toBeVisible();
    await expect(page.getByText("Test 詞彙")).toBeVisible();
    await expect(page.getByText("0 / 3 · 0%")).toBeVisible();
  });

  test("daily goal can be changed in settings", async ({ page }) => {
    await page.getByRole("button", { name: "設定" }).click();
    const option = page.getByRole("radio", { name: "50 張" });
    await option.click();
    await expect(option).toHaveAttribute("aria-checked", "true");
    await page.goto("/");
    await expect(page.getByTestId("daily-goal-progress")).toHaveText("0 / 50 張");
  });

  test("daily plan shows its schedule progress", async ({ page }) => {
    await page.getByRole("heading", { name: "Test 詞彙" }).click();
    await page.getByText("學習模式（瀏覽全部卡片）").click();
    // Fixture has 3 cards, so every day option is disabled; the default 5-day plan is used
    await page.getByLabel("分天計畫").click();
    await page.getByRole("button", { name: "開始學習" }).click();
    await expect(page).toHaveURL(/\/learn\/test-vocab\/session$/);
    await expect(page.getByRole("button", { name: /第 1 天/ })).toBeVisible();

    await page.goto("/");
    await page.getByRole("heading", { name: "Test 詞彙" }).click();
    await page.getByText("學習模式（瀏覽全部卡片）").click();
    await expect(page).toHaveURL(/\/learn\/test-vocab$/);
    const progress = page.getByTestId("plan-progress");
    await expect(progress).toBeVisible();
    await expect(progress).toContainText("第 1 / 5 天");
    await expect(progress).toContainText("進度正常");
  });
});
