import { describe, expect, it } from "vitest";
import {
  COMPACT_HEADER_OFF_PX,
  COMPACT_HEADER_ON_PX,
  formatCash,
  levelRingPercent,
  nextCompactHeader,
} from "./headerBehavior";

describe("nextCompactHeader", () => {
  it("collapses only after scrolling past 48 px", () => {
    expect(COMPACT_HEADER_ON_PX).toBe(48);
    expect(nextCompactHeader(false, 48)).toBe(false);
    expect(nextCompactHeader(false, 49)).toBe(true);
  });

  it("expands only at or below 24 px, so it does not flicker in between", () => {
    expect(COMPACT_HEADER_OFF_PX).toBe(24);
    expect(nextCompactHeader(true, 30)).toBe(true);
    expect(nextCompactHeader(true, 24)).toBe(false);
    expect(nextCompactHeader(false, 30)).toBe(false);
  });

  it("is full at the top of the page", () => {
    expect(nextCompactHeader(true, 0)).toBe(false);
  });
});

describe("formatCash", () => {
  // Digit grouping follows the browser locale, so only locale-free parts are asserted here.
  it("rounds to whole dollars, with a leading minus for debt", () => {
    expect(formatCash(12.6)).toBe("$13");
    expect(formatCash(0)).toBe("$0");
    expect(formatCash(-45)).toBe("-$45");
  });
});

describe("levelRingPercent", () => {
  it("is the share of the way to the next level, clamped to 0–100", () => {
    expect(levelRingPercent(50, 200)).toBe(25);
    expect(levelRingPercent(300, 200)).toBe(100);
    expect(levelRingPercent(-5, 200)).toBe(0);
    expect(levelRingPercent(10, 0)).toBe(0);
  });
});
