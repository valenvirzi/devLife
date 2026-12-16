import { describe, expect, it } from "vitest";
import { debugTapPerformance } from "./score";

describe("debugTapPerformance", () => {
  it("scales taps against the target and clamps to [0, 1]", () => {
    expect(debugTapPerformance(0, 10)).toBe(0);
    expect(debugTapPerformance(5, 10)).toBe(0.5);
    expect(debugTapPerformance(30, 10)).toBe(1);
    expect(debugTapPerformance(-2, 10)).toBe(0);
    expect(debugTapPerformance(3, 0)).toBe(0);
  });
});
