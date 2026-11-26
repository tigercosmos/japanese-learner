import { test, expect } from "@playwright/test";

test.describe("Daily learn (主動學習)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("requires a level before a round can start", async ({ page }) => {
    await page.getByTestId("daily-learn-entry").click();
    await expect(page).toHaveURL(/\/daily-learn$/);
    await expect(page.getByText("請先選擇至少一個等級")).toBeVisible();
    await expect(page.getByTestId("start-round")).toBeDisabled();

    await page.getByTestId("level-chips").getByRole("button", { name: "T1" }).click();
    await expect(page.getByTestId("remaining-count")).toContainText("單字 5 個 · 文法 4 個");
    await expect(page.getByTestId("start-round")).toBeEnabled();
  });

  test("shows vocabulary examples with furigana, Chinese, and pronunciation", async ({ page }) => {
    await page.getByTestId("daily-learn-entry").click();
    await page.getByTestId("level-chips").getByRole("button", { name: "N5", exact: true }).click();
    await page.getByTestId("start-round").click();

    const example = "アイスクリームがとけるよ。家に帰ったらすぐ冷凍庫に入れてね。";
    await expect(page.getByTestId("round-label")).toContainText("單字");
    await expect(page.getByText("アイスクリーム（あいすくりーむ）：冰淇淋。", { exact: true })).toBeVisible();
    await expect(page.getByText("例句", { exact: true })).toBeVisible();
    await expect(page.locator("ruby rt")).toHaveText(["いえ", "かえ", "れいとうこ", "い"]);
    await expect(page.getByText("冰淇淋要融化了喔。回家後馬上放進冷凍庫。", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: `播放發音：${example}`, exact: true })).toBeVisible();
  });

  test("browses a round, tests it, and can start another round", async ({ page }) => {
    await page.getByTestId("daily-learn-entry").click();
    await page.getByTestId("level-chips").getByRole("button", { name: "T1" }).click();
    // 5 vocab + 3 grammar per round → the fixtures (5 vocab, 4 grammar) give two rounds
    await page.getByRole("button", { name: "5 個" }).first().click();
    await page.getByRole("button", { name: "3 個" }).click();
    await page.getByTestId("start-round").click();
    await expect(page).toHaveURL(/\/daily-learn\/round\/0$/);
    await expect(page.getByTestId("round-label")).toContainText("第 1 輪");
    await expect(page.getByTestId("round-label")).toContainText("單字");

    await expect(page.getByText("1 / 8")).toBeVisible();
    await expect(page.getByText("例句", { exact: true })).toHaveCount(0);
    const next = page.getByRole("button", { name: /下一張|完成/ });
    for (let i = 0; i < 5; i++) {
      await next.click();
    }
    await expect(page.getByTestId("round-label")).toContainText("文法");
    await expect(page.locator("ruby rt")).toHaveText(["ほん", "よ"], { timeout: 15_000 });

    await next.click();
    await next.click();
    await expect(page.getByRole("button", { name: "播放發音：あの方は", exact: true })).toBeVisible();
    await expect(page.locator("ruby rt")).toHaveText(["かた", "かた", "せんせい"]);

    await next.click();
    await expect(page.getByText("第 1 輪看完了！")).toBeVisible();

    // Home reflects today's new cards
    await page.goto("/");
    await expect(page.getByTestId("daily-learn-entry")).toContainText("單字 5 · 文法 3 · 可再學一輪");

    // Test the round: chained through datasets with the daily-learn flow label
    await page.getByTestId("daily-learn-entry").click();
    await page.getByTestId("round-list").getByText("第 1 輪").click();
    for (let i = 0; i < 8; i++) {
      await page.getByRole("button", { name: /下一張|完成/ }).click();
    }
    await page.getByTestId("test-round").click();
    await expect(page).toHaveURL(/\/study\/[^/]+\/session$/);
    await expect(page.getByTestId("flow-label")).toContainText("主動學習測驗");

    // Another round picks only the remaining grammar card
    await page.goto("/");
    await page.getByTestId("daily-learn-entry").click();
    await page.getByTestId("start-round").click();
    await expect(page).toHaveURL(/\/daily-learn\/round\/1$/);
    await expect(page.getByText("1 / 1")).toBeVisible();
    await page.getByRole("button", { name: "完成" }).click();
    await expect(page.getByText("第 2 輪看完了！")).toBeVisible();

    // Nothing left after that
    await page.getByTestId("another-round").click();
    await expect(page).toHaveURL(/\/daily-learn$/);
    await expect(page.getByTestId("start-round")).toBeDisabled();
    await expect(page.getByTestId("start-round")).toContainText("都學過了");
  });
});
