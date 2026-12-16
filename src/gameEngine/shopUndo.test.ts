import { describe, expect, it } from "vitest";
import { createInitialRunState } from "./initialRun";
import { FOCUS_ITEMS, HOUSING_ITEMS } from "./itemsGeneration";
import {
  buyShopItem,
  sellShopItem,
  undoSellShopItem,
} from "./shopEngine";
import type { PassiveItem } from "./interfaces/Item";

function ownedItemState(item: PassiveItem, money: number) {
  const state = createInitialRunState();
  state.player.money = money;
  const bought = buyShopItem(state, item);
  if (!bought.ok) throw new Error("setup purchase failed");
  return bought.state;
}

describe("undoSellShopItem", () => {
  it("re-buys a sold Passive Item at its refund price so the money nets to zero", () => {
    const item = FOCUS_ITEMS[0];
    const owned = ownedItemState(item, 1000);
    const moneyBeforeSale = owned.player.money;

    const sold = sellShopItem(owned, item);
    if (!sold.ok) throw new Error("setup sale failed");
    expect(sold.state.player.ownedPassiveItemsIds).not.toContain(item.id);

    const undone = undoSellShopItem(
      sold.state,
      item,
      sold.refund,
      sold.focusPenaltyApplied,
    );
    expect(undone.ok).toBe(true);
    if (!undone.ok) return;

    expect(undone.state.player.money).toBe(moneyBeforeSale);
    expect(undone.state.player.ownedPassiveItemsIds).toContain(item.id);
    expect(undone.state.player.focusMax).toBe(owned.player.focusMax);
    expect(undone.state.player.energyMax).toBe(owned.player.energyMax);
  });

  it("restores the one-time Focus penalty from a Lifestyle downgrade, capped at focusMax", () => {
    const housing = HOUSING_ITEMS.find((entry) => entry.tier >= 1);
    expect(housing).toBeDefined();
    if (!housing) return;

    const owned = ownedItemState(housing, 5000);
    const sold = sellShopItem(owned, housing);
    if (!sold.ok) throw new Error("setup sale failed");
    expect(sold.focusPenaltyApplied).toBeGreaterThanOrEqual(0);

    const undone = undoSellShopItem(
      sold.state,
      housing,
      sold.refund,
      sold.focusPenaltyApplied,
    );
    expect(undone.ok).toBe(true);
    if (!undone.ok) return;

    expect(undone.state.player.currentFocus).toBe(
      Math.min(
        undone.state.player.focusMax,
        sold.state.player.currentFocus + sold.focusPenaltyApplied,
      ),
    );
  });

  it("rejects the undo when the item is already owned again", () => {
    const item = FOCUS_ITEMS[0];
    const owned = ownedItemState(item, 1000);

    const result = undoSellShopItem(owned, item, 10, 0);
    expect(result).toEqual({ ok: false, error: "itemAlreadyOwned" });
  });

  it("rejects the undo when the player cannot afford the refund price", () => {
    const item = FOCUS_ITEMS[0];
    const owned = ownedItemState(item, 1000);
    const sold = sellShopItem(owned, item);
    if (!sold.ok) throw new Error("setup sale failed");
    const broke = { ...sold.state, player: { ...sold.state.player, money: 0 } };

    const result = undoSellShopItem(broke, item, sold.refund, 0);
    expect(result).toEqual({ ok: false, error: "notEnoughMoney" });
  });
});
