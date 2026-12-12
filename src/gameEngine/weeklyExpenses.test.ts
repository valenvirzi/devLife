import { describe, expect, it } from "vitest";
import { createInitialPlayer } from "./initialRun";
import type { PassiveItem } from "./interfaces/Item";
import {
  calculateWeeklyExpenseBreakdown,
  calculateWeeklyExpenses,
  calculateWeeklyUpkeep,
} from "./weeklyExpenses";

const SAMPLE_CATALOG: PassiveItem[] = [
  {
    id: "focus-1-timer",
    name: "Timer",
    category: "focus",
    itemType: "passive",
    description: "No upkeep",
    imgSrc: "timer.png",
    cost: 120,
    tier: 1,
    statImpact: { focusRecovery: 2 },
  },
  {
    id: "learning-2-subscription",
    name: "Course Subscription",
    category: "learning",
    itemType: "passive",
    description: "Has upkeep",
    imgSrc: "sub.png",
    cost: 260,
    tier: 2,
    weeklyUpkeep: 15,
    statImpact: { learningSkills: 2 },
  },
  {
    id: "housing-2-studio",
    name: "Private Studio",
    category: "focus",
    itemType: "passive",
    description: "Lifestyle housing with upkeep",
    imgSrc: "studio.png",
    cost: 800,
    tier: 2,
    weeklyUpkeep: 85,
    statImpact: { focusRecovery: 6 },
  },
];

describe("calculateWeeklyExpenses", () => {
  it("returns base $40 living expenses when player owns no upkeep items", () => {
    const player = createInitialPlayer();

    expect(calculateWeeklyUpkeep(player, SAMPLE_CATALOG)).toBe(0);
    expect(calculateWeeklyExpenses(player, SAMPLE_CATALOG)).toBe(40);
    expect(calculateWeeklyExpenseBreakdown(player, SAMPLE_CATALOG)).toEqual({
      baseExpenses: 40,
      weeklyUpkeep: 0,
      totalExpenses: 40,
    });
  });

  it("sums base living expenses plus owned passive items' weeklyUpkeep", () => {
    const player = createInitialPlayer();
    player.ownedPassiveItemsIds = [
      "focus-1-timer",
      "learning-2-subscription",
      "housing-2-studio",
      "unknown-legacy-item",
    ];

    expect(calculateWeeklyUpkeep(player, SAMPLE_CATALOG)).toBe(100);
    expect(calculateWeeklyExpenses(player, SAMPLE_CATALOG)).toBe(140);
    expect(calculateWeeklyExpenseBreakdown(player, SAMPLE_CATALOG)).toEqual({
      baseExpenses: 40,
      weeklyUpkeep: 100,
      totalExpenses: 140,
    });
  });

  it("deduplicates repeated owned item IDs so upkeep is never double-counted", () => {
    const player = createInitialPlayer();
    player.ownedPassiveItemsIds = [
      "learning-2-subscription",
      "learning-2-subscription",
    ];

    expect(calculateWeeklyUpkeep(player, SAMPLE_CATALOG)).toBe(15);
    expect(calculateWeeklyExpenses(player, SAMPLE_CATALOG)).toBe(55);
  });
});
