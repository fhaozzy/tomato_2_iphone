import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "td_settings",
      JSON.stringify({
        workMinutes: 1,
        breakMinutes: 1,
        longBreakMinutes: 1,
        autoBreak: false,
        longBreakEnabled: true,
        soundEnabled: false,
        masterVolume: 0.2,
        sceneVolume: 0.2,
        selectedScene: "pink",
        themeId: "strawberry-dawn"
      })
    );
  });
  await page.goto("/");
});

test("start focus from idle", async ({ page }) => {
  const startBtn = page.locator("#mainBtn");
  await expect(startBtn).toBeVisible();
  await startBtn.click();
  await expect(page.locator("#timerSub")).toContainText("专心中");
});
