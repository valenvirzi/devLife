import { describe, expect, it } from "vitest";
import { nextTrapIndex } from "./focusTrap";

describe("nextTrapIndex", () => {
  it("returns null with nothing focusable", () => {
    expect(nextTrapIndex(0, -1, false)).toBeNull();
  });
  it("wraps forward from the last control to the first", () => {
    expect(nextTrapIndex(3, 2, false)).toBe(0);
  });
  it("wraps backward from the first control to the last", () => {
    expect(nextTrapIndex(3, 0, true)).toBe(2);
  });
  it("lets the browser move focus in the middle", () => {
    expect(nextTrapIndex(3, 1, false)).toBeNull();
    expect(nextTrapIndex(3, 1, true)).toBeNull();
  });
  it("pulls stray focus back into the trap", () => {
    expect(nextTrapIndex(3, -1, false)).toBe(0);
    expect(nextTrapIndex(3, -1, true)).toBe(2);
  });
  it("keeps a single control trapped", () => {
    expect(nextTrapIndex(1, 0, false)).toBe(0);
    expect(nextTrapIndex(1, 0, true)).toBe(0);
  });
});
