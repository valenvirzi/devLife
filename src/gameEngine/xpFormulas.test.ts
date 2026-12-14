import { describe, expect, it } from "vitest";
import { getXpForNextLevel } from "./xpFormulas";

describe("getXpForNextLevel", () => {
  it("returns expected XP thresholds rounded up to the nearest 10", () => {
    expect(getXpForNextLevel(1)).toBe(100);
    expect(getXpForNextLevel(2)).toBe(250);
    expect(getXpForNextLevel(5)).toBe(810);
  });

  it("scales monotonically as player level increases", () => {
    for (let level = 1; level < 20; level++) {
      expect(getXpForNextLevel(level + 1)).toBeGreaterThan(
        getXpForNextLevel(level),
      );
      expect(getXpForNextLevel(level) % 10).toBe(0);
    }
  });
});
