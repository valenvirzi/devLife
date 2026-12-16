import { describe, expect, it } from "vitest";
import { createInitialRunState } from "./initialRun";
import {
  CONSUMABLE_ITEMS,
  FOCUS_ITEMS,
  HOUSING_ITEMS,
} from "./itemsGeneration";
import { buyShopItem, getItemResaleValue } from "./shopEngine";
import {
  getPurchasePreview,
  getSellPreview,
  getShopSummary,
} from "./shopPreview";

describe("getPurchasePreview", () => {
  it("computes stat deltas, cash, and weekly net cash for a standard passive item", () => {
    const state = createInitialRunState();
    state.player.money = 1000;
    const item = FOCUS_ITEMS[0]; // Tomatoro Timer (no upkeep)

    const preview = getPurchasePreview(state, item);
    expect(preview.canPurchase).toBe(true);
    expect(preview.error).toBeNull();
    expect(preview.cost).toBe(item.cost);
    expect(preview.moneyBefore).toBe(1000);
    expect(preview.moneyAfter).toBe(1000 - item.cost);
    expect(preview.replacedLifestyleItem).toBeNull();
    expect(preview.weeklyUpkeepAfter).toBe(preview.weeklyUpkeepBefore);
    expect(preview.weeklyNetCashAfter).toBe(preview.weeklyNetCashBefore);
    expect(preview.statDeltas.length).toBeGreaterThan(0);

    for (const delta of preview.statDeltas) {
      expect(delta.after - delta.before).toBe(delta.delta);
      expect(delta.delta).toBeGreaterThan(0);
    }
  });

  it("reflects weekly upkeep and weekly net cash delta for upkeep items", () => {
    const state = createInitialRunState();
    state.player.money = 2000;
    const upkeepItem = FOCUS_ITEMS.find(
      (entry) => (entry.weeklyUpkeep ?? 0) > 0,
    );
    expect(upkeepItem).toBeDefined();
    if (!upkeepItem) return;

    const preview = getPurchasePreview(state, upkeepItem);
    expect(preview.canPurchase).toBe(true);
    expect(preview.weeklyUpkeepAfter).toBe(
      preview.weeklyUpkeepBefore + (upkeepItem.weeklyUpkeep ?? 0),
    );
    expect(preview.weeklyNetCashAfter).toBe(
      preview.weeklyNetCashBefore - (upkeepItem.weeklyUpkeep ?? 0),
    );
  });

  it("reports replacedLifestyleItem and net stat/upkeep deltas when upgrading lifestyle", () => {
    const state = createInitialRunState();
    state.player.money = 10000;
    const tier1 = HOUSING_ITEMS[0];
    const tier2 = HOUSING_ITEMS[1];

    const boughtTier1 = buyShopItem(state, tier1);
    expect(boughtTier1.ok).toBe(true);
    if (!boughtTier1.ok) return;

    const preview = getPurchasePreview(boughtTier1.state, tier2);
    expect(preview.canPurchase).toBe(true);
    expect(preview.replacedLifestyleItem?.id).toBe(tier1.id);

    const expectedUpkeepDelta =
      (tier2.weeklyUpkeep ?? 0) - (tier1.weeklyUpkeep ?? 0);
    expect(preview.weeklyUpkeepAfter - preview.weeklyUpkeepBefore).toBe(
      expectedUpkeepDelta,
    );
    expect(preview.weeklyNetCashAfter - preview.weeklyNetCashBefore).toBe(
      -expectedUpkeepDelta,
    );
    expect(preview.statDeltas.length).toBeGreaterThan(0);
  });

  it("computes bag quantity and instant consume effect preview for consumables", () => {
    const state = createInitialRunState();
    state.player.money = 500;
    state.player.currentEnergy = 40;
    const espresso = CONSUMABLE_ITEMS[0];

    const preview = getPurchasePreview(state, espresso);
    expect(preview.canPurchase).toBe(true);
    expect(preview.itemType).toBe("consumable");
    expect(preview.bagQuantityBefore).toBe(0);
    expect(preview.bagQuantityAfter).toBe(1);
    expect(preview.statDeltas).toEqual([]);
    expect(preview.consumeEffectDeltas.length).toBeGreaterThan(0);

    const energyDelta = preview.consumeEffectDeltas.find(
      (entry) => entry.statKey === "currentEnergy",
    );
    expect(energyDelta).toBeDefined();
    expect(energyDelta?.before).toBe(40);
    expect(energyDelta?.after).toBeGreaterThan(40);
    expect(energyDelta?.max).toBe(state.player.energyMax);
  });

  it("returns canPurchase=false with error when player cannot afford item", () => {
    const state = createInitialRunState();
    state.player.money = 0;
    const item = FOCUS_ITEMS[0];

    const preview = getPurchasePreview(state, item);
    expect(preview.canPurchase).toBe(false);
    expect(preview.error).toBe("notEnoughMoney");
    expect(preview.moneyAfter).toBe(0);
    expect(preview.statDeltas).toEqual([]);
  });
});

describe("getSellPreview", () => {
  it("returns refund, lost stats, and upkeep relief for an owned passive item", () => {
    const state = createInitialRunState();
    state.player.money = 5000;
    const housing = HOUSING_ITEMS[0];

    const bought = buyShopItem(state, housing);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;

    const preview = getSellPreview(bought.state, housing);
    expect(preview.canSell).toBe(true);
    expect(preview.error).toBeNull();
    expect(preview.refund).toBe(getItemResaleValue(housing));
    expect(preview.moneyAfter).toBe(bought.state.player.money + preview.refund);
    expect(preview.isLifestyleDowngrade).toBe(true);
    expect(preview.focusPenaltyApplied).toBeGreaterThan(0);
    expect(preview.weeklyUpkeepAfter).toBe(0);
    expect(preview.weeklyNetCashAfter).toBe(
      preview.weeklyNetCashBefore + (housing.weeklyUpkeep ?? 0),
    );
    expect(preview.lostStats.length).toBeGreaterThan(0);
    for (const stat of preview.lostStats) {
      expect(stat.delta).toBeLessThan(0);
    }
  });

  it("returns canSell=false for unowned items", () => {
    const state = createInitialRunState();
    const preview = getSellPreview(state, FOCUS_ITEMS[0]);
    expect(preview.canSell).toBe(false);
    expect(preview.error).toBe("itemNotOwned");
  });
});

describe("getShopSummary", () => {
  it("summarizes weekly upkeep, owned passives, and owned consumables", () => {
    const state = createInitialRunState();
    state.player.money = 5000;

    const boughtHousing = buyShopItem(state, HOUSING_ITEMS[0]);
    expect(boughtHousing.ok).toBe(true);
    if (!boughtHousing.ok) return;

    const boughtConsumable = buyShopItem(
      boughtHousing.state,
      CONSUMABLE_ITEMS[0],
    );
    expect(boughtConsumable.ok).toBe(true);
    if (!boughtConsumable.ok) return;

    const summary = getShopSummary(boughtConsumable.state);
    expect(summary.ownedPassiveCount).toBe(1);
    expect(summary.ownedConsumableCount).toBe(1);
    expect(summary.totalWeeklyUpkeep).toBe(HOUSING_ITEMS[0].weeklyUpkeep ?? 0);
    expect(summary.totalWeeklyExpenses).toBe(
      summary.baseExpenses + summary.totalWeeklyUpkeep,
    );
    expect(summary.weeklyNetCash).toBe(
      summary.weeklyIncome - summary.totalWeeklyExpenses,
    );
  });
});
