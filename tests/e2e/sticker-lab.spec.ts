import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "td_profile",
      JSON.stringify({
        coins: 999,
        xp: 0,
        level: 1,
        streakDays: 0,
        makeupToken: 1,
        makeupWeekKey: "",
        totalWorkSessions: 0,
        totalWorkMinutes: 0,
        noPauseRun: 0,
        ownedAccessories: ["bow"],
        ownedBackgrounds: ["strawberry-dawn"],
        ownedStickers: ["spark-star"],
        equippedAccessory: "bow",
        equippedBackground: "strawberry-dawn",
        achievements: [],
        placedStickers: []
      })
    );
  });
});

test("allows placing, dragging, and removing unlocked stickers", async ({ page }) => {
  await page.goto("/");
  await page.locator("#btnRewards").click();

  await page.locator('button[data-place-sticker-id="spark-star"]').first().click();
  const placed = page.locator(".board-sticker").first();
  await expect(placed).toBeVisible();

  const before = await placed.getAttribute("style");
  const dragHandle = placed.locator(".board-sticker-body");
  const box = await dragHandle.boundingBox();
  if (!box) throw new Error("sticker drag handle missing");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40);
  await page.mouse.up();

  const after = await placed.getAttribute("style");
  expect(after).not.toEqual(before);

  await placed.locator(".board-sticker-remove").click();
  await expect(page.locator(".board-sticker")).toHaveCount(0);
});

