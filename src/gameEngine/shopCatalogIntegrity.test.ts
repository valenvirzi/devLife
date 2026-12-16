import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  COMMUTE_ITEMS,
  CONSUMABLE_ITEMS,
  ENERGY_ITEMS,
  FOCUS_ITEMS,
  HOUSING_ITEMS,
  LEARNING_ITEMS,
  PROGRAMMING_ITEMS,
  SOFT_ITEMS,
} from "./itemsGeneration";

const ALL_CATALOG_ITEMS = [
  ...FOCUS_ITEMS,
  ...ENERGY_ITEMS,
  ...PROGRAMMING_ITEMS,
  ...SOFT_ITEMS,
  ...LEARNING_ITEMS,
  ...HOUSING_ITEMS,
  ...COMMUTE_ITEMS,
  ...CONSUMABLE_ITEMS,
];

describe("Shop catalog artwork integrity (#12)", () => {
  it("every v1.0 shop item references an existing PNG asset in public/", () => {
    const publicDir = resolve(process.cwd(), "public");
    const missing: string[] = [];

    for (const item of ALL_CATALOG_ITEMS) {
      const normalized = item.imgSrc.trim().replace(/^\/+/, "");
      expect(normalized, `Item "${item.id}" has empty imgSrc`).not.toBe("");
      const assetPath = resolve(publicDir, normalized);
      if (!existsSync(assetPath)) {
        missing.push(`${item.id} -> ${normalized}`);
      }
    }

    expect(missing).toEqual([]);
  });
});
