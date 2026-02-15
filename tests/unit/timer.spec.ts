import { describe, expect, it } from "vitest";
import { calcRemainingPaused, calcRemainingRunning } from "../../src/timer/timer";

describe("timer remaining formula", () => {
  it("uses running formula", () => {
    const remaining = calcRemainingRunning(10_000, 2_000, 9_000);
    expect(remaining).toBe(3_000);
  });

  it("uses paused formula", () => {
    const remaining = calcRemainingPaused(50_000, 3_000, 40_000);
    expect(remaining).toBe(13_000);
  });
});
