import { describe, expect, it } from "vitest";
import { parseInviteQuery } from "../../src/state/invite";
import { type AppState } from "../../src/state/types";

function mockState(): AppState {
  return {
    settings: {
      workMinutes: 25,
      breakMinutes: 5,
      longBreakMinutes: 15,
      autoBreak: false,
      longBreakEnabled: true,
      soundEnabled: false,
      masterVolume: 0.5,
      sceneVolume: 0.5,
      selectedScene: "pink",
      themeId: "strawberry-dawn"
    },
    profile: {
      coins: 0,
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
    },
    history: {
      daily: {},
      sceneMinutes: { white: 0, pink: 0, brown: 0, fan: 0, hum: 0, rain: 0 }
    },
    planner: {
      items: []
    },
    timer: {
      state: "IDLE",
      remainingMs: 0,
      session: null,
      hadPauseInWork: false,
      settlement: null
    },
    ui: {
      page: "timer",
      soundDrawerOpen: false,
      showExitConfirm: false,
      lockMode: false,
      lockPlanId: null,
      lockNotice: ""
    }
  };
}

describe("invite query parser", () => {
  it("parses personalization patches", () => {
    const payload = parseInviteQuery(
      "?uid=gf01&gift=66&theme=mint-air&scene=rain&sound=1&work=40&break=10&long=20&autoBreak=1&longBreak=0",
      mockState()
    );
    expect(payload).not.toBeNull();
    expect(payload?.profilePatch.inviteUid).toBe("gf01");
    expect(payload?.profilePatch.coins).toBe(66);
    expect(payload?.settingsPatch.themeId).toBe("mint-air");
    expect(payload?.settingsPatch.selectedScene).toBe("rain");
    expect(payload?.settingsPatch.soundEnabled).toBe(true);
    expect(payload?.settingsPatch.workMinutes).toBe(40);
    expect(payload?.settingsPatch.breakMinutes).toBe(10);
    expect(payload?.settingsPatch.longBreakMinutes).toBe(20);
    expect(payload?.settingsPatch.autoBreak).toBe(true);
    expect(payload?.settingsPatch.longBreakEnabled).toBe(false);
  });

  it("parses starter plan from link", () => {
    const payload = parseInviteQuery(
      "?seed=gift_a&planTitle=Morning+Focus&planScope=tomorrow&planTime=08:30&planDuration=35&planLock=1",
      mockState()
    );
    expect(payload).not.toBeNull();
    expect(payload?.seed).toBe("gift_a");
    expect(payload?.planDraft?.title).toBe("Morning Focus");
    expect(payload?.planDraft?.scope).toBe("tomorrow");
    expect(payload?.planDraft?.time).toBe("08:30");
    expect(payload?.planDraft?.durationMinutes).toBe(35);
    expect(payload?.planDraft?.autoLock).toBe(true);
  });
});

