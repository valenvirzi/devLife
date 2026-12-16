import { describe, expect, it } from "vitest";
import {
  COMPACT_HEADER_OFF_PX,
  COMPACT_HEADER_ON_PX,
  nextCompactHeader,
  nextTesterTap,
  TESTER_TAP_WINDOW_MS,
  type TesterTapState,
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

describe("nextTesterTap", () => {
  const start: TesterTapState = { count: 0, last: 0 };

  function runTaps(times: number[]) {
    let state = start;
    return times.map((now) => {
      const result = nextTesterTap(state, now);
      state = result.next;
      return result;
    });
  }

  it("unlocks on the fourth rapid tap, and the earlier taps do not", () => {
    const results = runTaps([1000, 1100, 1200, 1300]);
    expect(results.map((r) => r.unlock)).toEqual([false, false, false, true]);
  });

  it("keeps the first tap as a normal navigation and the next taps on the page", () => {
    const results = runTaps([1000, 1100, 1200, 1300]);
    expect(results.map((r) => r.suppressNavigation)).toEqual([
      false,
      true,
      true,
      true,
    ]);
  });

  it("starts a new streak after a pause longer than the window", () => {
    const results = runTaps([1000, 1100, 1100 + TESTER_TAP_WINDOW_MS + 1]);
    expect(results[2].next.count).toBe(1);
    expect(results[2].unlock).toBe(false);
  });

  it("resets after an unlock, so a fifth tap starts again", () => {
    const results = runTaps([1000, 1100, 1200, 1300, 1400]);
    expect(results[3].next.count).toBe(0);
    expect(results[4].unlock).toBe(false);
    expect(results[4].suppressNavigation).toBe(false);
  });
});
