import { describe, expect, it } from "vitest";
import { pickSettlementFx } from "../../src/assets/settlementEffects";
import { type SettlementInfo } from "../../src/state/types";

function baseSettlement(): SettlementInfo {
  return {
    workMinutes: 25,
    baseCoins: 5,
    bonusCoins: 2,
    coins: 7,
    xp: 250,
    uninterrupted: true,
    streakBefore: 1,
    streakAfter: 2,
    streakIncreased: true,
    usedMakeupToken: false,
    unlockedAchievements: [],
    cycleIndex: 1,
    longBreakNext: false
  };
}

describe("settlement effects picker", () => {
  it("prioritizes achievements with firework", () => {
    const settlement = baseSettlement();
    settlement.unlockedAchievements = ["first_focus"];
    const fx = pickSettlementFx(settlement);
    expect(fx.id).toBe("firework");
  });

  it("uses streak flame when streak grows", () => {
    const settlement = baseSettlement();
    settlement.unlockedAchievements = [];
    settlement.streakIncreased = true;
    const fx = pickSettlementFx(settlement);
    expect(fx.id).toBe("streak_flame");
  });

  it("uses starburst when uninterrupted without streak increment", () => {
    const settlement = baseSettlement();
    settlement.unlockedAchievements = [];
    settlement.streakIncreased = false;
    settlement.uninterrupted = true;
    const fx = pickSettlementFx(settlement);
    expect(fx.id).toBe("starburst");
  });

  it("uses coin rain before rotation when long break is next", () => {
    const settlement = baseSettlement();
    settlement.unlockedAchievements = [];
    settlement.streakIncreased = false;
    settlement.uninterrupted = false;
    settlement.longBreakNext = true;
    const fx = pickSettlementFx(settlement);
    expect(fx.id).toBe("coin_rain");
  });

  it("rotates fallback effects by cycle index", () => {
    const first = baseSettlement();
    first.unlockedAchievements = [];
    first.streakIncreased = false;
    first.uninterrupted = false;
    first.longBreakNext = false;
    first.cycleIndex = 1;

    const third = { ...first, cycleIndex: 3 };
    const fifth = { ...first, cycleIndex: 5 };

    expect(pickSettlementFx(first).id).toBe("confetti");
    expect(pickSettlementFx(third).id).toBe("halo_pulse");
    expect(pickSettlementFx(fifth).id).toBe("confetti");
  });
});
