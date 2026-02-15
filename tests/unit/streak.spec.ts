import { describe, expect, it } from "vitest";
import { applyWorkCompletionReward } from "../../src/state/rewards";
import { type History, type Profile } from "../../src/state/types";

function baseProfile(): Profile {
  return {
    coins: 0,
    xp: 0,
    level: 1,
    streakDays: 3,
    makeupToken: 1,
    makeupWeekKey: "2026-W07",
    lastCompletedDate: "2026-02-13",
    totalWorkSessions: 4,
    totalWorkMinutes: 100,
    noPauseRun: 2,
    ownedAccessories: ["bow"],
    ownedBackgrounds: ["strawberry-dawn"],
    ownedStickers: ["spark-star"],
    equippedAccessory: "bow",
    equippedBackground: "strawberry-dawn",
    achievements: [],
    placedStickers: []
  };
}

function baseHistory(): History {
  return {
    daily: {},
    sceneMinutes: { white: 0, pink: 0, brown: 0, fan: 0, hum: 0, rain: 0 }
  };
}

describe("streak logic", () => {
  it("uses makeup token for one-day miss", () => {
    const res = applyWorkCompletionReward({
      profile: baseProfile(),
      history: baseHistory(),
      workMinutes: 25,
      hadPause: false,
      cycleIndex: 1,
      longBreakNext: false,
      now: new Date("2026-02-15T08:00:00")
    });

    expect(res.settlement.usedMakeupToken).toBe(true);
    expect(res.profile.makeupToken).toBe(0);
    expect(res.profile.streakDays).toBe(3);
  });
});
