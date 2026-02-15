import { expect, test } from "@playwright/test";

async function holdMainButton(page: import("@playwright/test").Page, ms: number): Promise<void> {
  const btn = page.locator("#mainBtn");
  const box = await btn.boundingBox();
  if (!box) throw new Error("main button box unavailable");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

test("long press 2s pauses working", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "td_settings",
      JSON.stringify({
        workMinutes: 2,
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
  await holdMainButton(page, 2100);
  await expect(page.locator("#timerSub")).toContainText("等你回来");
});
