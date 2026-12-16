import { describe, expect, it } from "vitest";
import { resultToFeedback } from "./resultToFeedback";

describe("resultToFeedback", () => {
  it("maps decompression results to a success event", () => {
    expect(resultToFeedback({
      action: "decompress",
      success: true,
      energySpent: 8,
      focusGained: 12,
    })).toEqual([{
      type: "decompress",
      energySpent: 8,
      focusGained: 12,
    }]);
  });

  it("maps failures to error events", () => {
    expect(resultToFeedback({
      action: "courseEnrolled",
      success: false,
      error: "courseUnavailable",
    })).toEqual([{ type: "error", code: "courseUnavailable" }]);
  });

  it("maps critical completed work to matching events", () => {
    expect(resultToFeedback({
      action: "taskWork",
      success: true,
      critBonus: 5,
      isCompleted: true,
    }).map((event) => event.type)).toEqual(["crit", "taskComplete"]);
  });
});
