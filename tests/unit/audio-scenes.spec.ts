import { describe, expect, it } from "vitest";
import { SCENE_IDS } from "../../src/audio/scenes";
import { AUDIO } from "../../src/state/constants";

describe("scene metadata", () => {
  it("contains six fixed scenes", () => {
    expect(SCENE_IDS).toEqual(["white", "pink", "brown", "fan", "hum", "rain"]);
  });

  it("uses fixed fade duration", () => {
    expect(AUDIO.fadeMs).toBe(300);
  });
});
