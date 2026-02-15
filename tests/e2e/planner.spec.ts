import { expect, test } from "@playwright/test";

test("can create and run a plan immediately with lock mode", async ({ page }) => {
  await page.goto("/");
  await page.locator("#plannerBtn").click();

  await page.locator("#planTitle").fill("E2E Plan");
  await page.locator("#planScope").selectOption("tomorrow");
  await page.locator("#planTime").fill("09:00");
  await page.locator("#planDuration").fill("25");
  await page.locator("#plannerForm .main-btn").click();

  await expect(page.locator(".planner-item")).toHaveCount(1);
  await page.locator('button[data-action="run"]').first().click();

  await expect(page.locator("#lockBanner")).toBeVisible();
  await expect(page.locator("#timerSub")).toBeVisible();
});

