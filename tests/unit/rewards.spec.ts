import { describe, expect, it } from "vitest";
import { applyWorkCompletionReward } from "../../src/state/rewards";
import { type History, type Profile } from "../../src/state/types";

function mockProfile(): Profile {
  return {
    coins: 0,
    xp: 0,
    level: 1,
    streakDays: 0,
    makeupToken: 1,
    makeupWeekKey: "",
    lastCompletedDate: undefined,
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
  };
}

function mockHistory(): History {
  return {
    daily: {},
    sceneMinutes: { white: 0, pink: 0, brown: 0, fan: 0, hum: 0, rain: 0 }
  };
}

describe("reward formula", () => {
  it("awards base + bonus when uninterrupted", () => {
    const result = applyWorkCompletionReward({
      profile: mockProfile(),
      history: mockHistory(),
      workMinutes: 25,
      hadPause: false,
      cycleIndex: 1,
      longBreakNext: false,
      now: new Date("2026-02-15T09:00:00")
    });
    expect(result.settlement.baseCoins).toBe(5);
    expect(result.settlement.bonusCoins).toBe(2);
    expect(result.settlement.coins).toBe(7);
    expect(result.settlement.xp).toBe(250);
  });

  it("removes bonus when paused", () => {
    const result = applyWorkCompletionReward({
      profile: mockProfile(),
      history: mockHistory(),
      workMinutes: 25,
      hadPause: true,
      cycleIndex: 1,
      longBreakNext: false,
      now: new Date("2026-02-15T09:00:00")
    });
    expect(result.settlement.bonusCoins).toBe(0);
    expect(result.settlement.coins).toBe(5);
  });
});
