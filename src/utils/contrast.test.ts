import { describe, expect, it } from "vitest";
import { contrastRatio, parseColor } from "./contrast";

describe("contrast utilities", () => {
  it("parses hex and rgba colors", () => {
    expect(parseColor("#fff")).toEqual([255, 255, 255, 1]);
    expect(parseColor("#0b1120")).toEqual([11, 17, 32, 1]);
    expect(parseColor("rgba(22, 34, 62, 0.56)")).toEqual([22, 34, 62, 0.56]);
  });

  it("returns 21 for black on white and 1 for identical colors", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#336699", "#336699")).toBeCloseTo(1, 5);
  });

  it("composites a translucent background over its backdrop", () => {
    const opaque = contrastRatio("#ffffff", "#000000");
    const translucent = contrastRatio("#ffffff", "rgba(0, 0, 0, 0.5)", "#ffffff");
    expect(translucent).toBeLessThan(opaque);
  });

  it("rejects unsupported formats", () => {
    expect(() => parseColor("hsl(0, 0%, 0%)")).toThrow();
  });
});
