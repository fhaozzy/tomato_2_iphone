import { expect, test } from "@playwright/test";

test("shows settlement after a short work", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "td_settings",
      JSON.stringify({
        workMinutes: 0.03,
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
  await page.locator("#mainBtn").click();
  await expect(page.locator("#settlementTitle")).toContainText("完成", { timeout: 8_000 });
});
