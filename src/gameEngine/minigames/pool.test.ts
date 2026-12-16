import { describe, expect, it } from "vitest";
import {
  createSeededRng,
  drawMinigame,
  getEligibleDraws,
  getPayoffMultiplier,
  type MinigameDefinition,
} from "./pool";
import { DEBUG_TAP, MINIGAME_DEFINITIONS } from "./registry";

function def(
  id: string,
  pools: MinigameDefinition["pools"],
  extra: Partial<MinigameDefinition> = {},
): MinigameDefinition {
  return {
    id,
    titleKey: `${id}.title`,
    rulesKey: `${id}.rules`,
    pools,
    durationFor: () => 10000,
    difficultyParams: () => ({}),
    ...extra,
  };
}

const DEFS = [
  def("a", ["jobTask"]),
  def("b", ["jobTask", "finalProject"], {
    variants: [{ id: "b:hard", titleKey: "b.hard", payoffMultiplier: 1.25 }],
  }),
  def("c", ["finalProject"]),
  def("dev", ["jobTask"], { devOnly: true }),
];

describe("pool eligibility", () => {
  it("includes only minigames of the pool", () => {
    const ids = getEligibleDraws({ pool: "jobTask", definitions: DEFS, unlockedVariants: [] }).map(
      (draw) => draw.minigameId,
    );
    expect(ids).toEqual(["a", "b"]);
    const finalIds = getEligibleDraws({ pool: "finalProject", definitions: DEFS, unlockedVariants: [] }).map(
      (draw) => draw.minigameId,
    );
    expect(finalIds).toEqual(["b", "c"]);
  });

  it("adds unlocked variants as their own entries", () => {
    const locked = getEligibleDraws({ pool: "jobTask", definitions: DEFS, unlockedVariants: [] });
    expect(locked.some((draw) => draw.variantId)).toBe(false);
    const unlocked = getEligibleDraws({ pool: "jobTask", definitions: DEFS, unlockedVariants: ["b:hard"] });
    expect(unlocked).toContainEqual({ minigameId: "b", variantId: "b:hard" });
  });

  it("hides dev-only minigames unless the dev flag is on", () => {
    const base = { pool: "jobTask" as const, definitions: DEFS, unlockedVariants: [] };
    expect(getEligibleDraws(base).some((draw) => draw.minigameId === "dev")).toBe(false);
    expect(
      getEligibleDraws({ ...base, includeDevOnly: true }).some((draw) => draw.minigameId === "dev"),
    ).toBe(true);
  });

  it("ships debugTap as the only dev-only minigame, off in production pools", () => {
    expect(DEBUG_TAP.devOnly).toBe(true);
    const prodJobTaskDraws = getEligibleDraws({
      pool: "jobTask",
      definitions: MINIGAME_DEFINITIONS,
      unlockedVariants: [],
    });
    expect(prodJobTaskDraws.some((draw) => draw.minigameId === "debugTap")).toBe(false);
    expect(prodJobTaskDraws).toContainEqual({ minigameId: "bugSquash", variantId: null });
    const devFinalProjectDraws = getEligibleDraws({
      pool: "finalProject",
      definitions: MINIGAME_DEFINITIONS,
      unlockedVariants: [],
      includeDevOnly: true,
    });
    expect(devFinalProjectDraws).toContainEqual({ minigameId: "debugTap", variantId: null });
    expect(devFinalProjectDraws).toContainEqual({ minigameId: "wordRain", variantId: null });
  });
});

describe("drawMinigame", () => {
  const base = { pool: "jobTask" as const, definitions: DEFS, unlockedVariants: [] as string[] };

  it("is deterministic for a seed", () => {
    const run = (seed: number) => {
      const rng = createSeededRng(seed);
      return Array.from({ length: 20 }, () => drawMinigame({ ...base, rng })?.minigameId);
    };
    expect(run(7)).toEqual(run(7));
  });

  it("never repeats the last minigame, variants count as their base", () => {
    const rng = createSeededRng(42);
    let last: string | null = null;
    for (let i = 0; i < 300; i += 1) {
      const draw = drawMinigame({ ...base, unlockedVariants: ["b:hard"], lastMinigameId: last, rng });
      expect(draw).not.toBeNull();
      expect(draw!.minigameId).not.toBe(last);
      last = draw!.minigameId;
    }
  });

  it("is roughly uniform over eligible entries", () => {
    const rng = createSeededRng(99);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 3000; i += 1) {
      const draw = drawMinigame({ ...base, unlockedVariants: ["b:hard"], rng })!;
      const key = `${draw.minigameId}/${draw.variantId}`;
      counts[key] = (counts[key] ?? 0) + 1;
    }
    expect(Object.keys(counts)).toHaveLength(3);
    for (const count of Object.values(counts)) {
      expect(count).toBeGreaterThan(800);
      expect(count).toBeLessThan(1200);
    }
  });

  it("allows a repeat when it is the only eligible minigame", () => {
    const rng = createSeededRng(1);
    const draw = drawMinigame({
      pool: "finalProject",
      definitions: [def("solo", ["finalProject"])],
      unlockedVariants: [],
      lastMinigameId: "solo",
      rng,
    });
    expect(draw).toEqual({ minigameId: "solo", variantId: null });
  });

  it("returns null when nothing is eligible", () => {
    expect(
      drawMinigame({ pool: "jobTask", definitions: [], unlockedVariants: [], rng: () => 0 }),
    ).toBeNull();
  });

  it("stays inside the list for an rng of exactly 1", () => {
    expect(drawMinigame({ ...base, rng: () => 0.9999999 })).not.toBeNull();
  });
});

describe("getPayoffMultiplier", () => {
  it("multiplies the definition and variant payoffs", () => {
    const withPayoff = def("k", ["finalProject"], {
      payoffMultiplier: 1.5,
      variants: [{ id: "k:v", titleKey: "k.v", payoffMultiplier: 1.25 }],
    });
    expect(getPayoffMultiplier(withPayoff, null)).toBe(1.5);
    expect(getPayoffMultiplier(withPayoff, "k:v")).toBeCloseTo(1.875);
    expect(getPayoffMultiplier(def("p", ["jobTask"]), null)).toBe(1);
  });
});
