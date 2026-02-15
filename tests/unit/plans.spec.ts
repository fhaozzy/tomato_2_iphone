import { describe, expect, it } from "vitest";
import { createPlanFromDraft, getDuePlans, markOverdueAsMissed } from "../../src/state/plans";
import { type FocusPlan } from "../../src/state/types";

describe("planner helpers", () => {
  it("creates tomorrow plan with valid draft", () => {
    const now = new Date("2026-02-15T08:00:00").getTime();
    const res = createPlanFromDraft(
      {
        title: "deep work",
        scope: "tomorrow",
        time: "09:30",
        durationMinutes: 30,
        autoLock: true
      },
      now
    );
    expect(res.error).toBeNull();
    expect(res.plan?.scope).toBe("tomorrow");
  });

  it("rejects out-of-range week date", () => {
    const now = new Date("2026-02-15T08:00:00").getTime();
    const res = createPlanFromDraft(
      {
        title: "bad week plan",
        scope: "week",
        date: "2026-03-10",
        time: "09:30",
        durationMinutes: 25,
        autoLock: true
      },
      now
    );
    expect(res.plan).toBeNull();
    expect(res.error).toBeTruthy();
  });

  it("returns due plans in time order", () => {
    const items: FocusPlan[] = [
      {
        id: "b",
        title: "b",
        scope: "today",
        startAt: 20,
        durationMinutes: 25,
        autoLock: true,
        status: "pending",
        createdAt: 1
      },
      {
        id: "a",
        title: "a",
        scope: "today",
        startAt: 10,
        durationMinutes: 25,
        autoLock: true,
        status: "pending",
        createdAt: 1
      },
      {
        id: "c",
        title: "c",
        scope: "today",
        startAt: 30,
        durationMinutes: 25,
        autoLock: true,
        status: "completed",
        createdAt: 1
      }
    ];
    const due = getDuePlans(items, 25);
    expect(due.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("marks old pending plans as missed", () => {
    const now = 1_000_000;
    const items: FocusPlan[] = [
      {
        id: "late",
        title: "late",
        scope: "today",
        startAt: now - 40 * 60 * 1000,
        durationMinutes: 20,
        autoLock: true,
        status: "pending",
        createdAt: now - 100
      }
    ];
    const marked = markOverdueAsMissed(items, now, 30 * 60 * 1000);
    expect(marked[0].status).toBe("missed");
  });
});

