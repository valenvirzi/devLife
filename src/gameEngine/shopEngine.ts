import type { CareerRunState } from "./initialRun";
import type { LifestyleSlot, PassiveItem, ShopItem } from "./interfaces/Item";
import type { Player } from "./interfaces/Player";
import {
  applyItemEffectsToPlayer,
  revertPassiveItemEffectsFromPlayer,
} from "./ItemEffectsFunctions";
import { ALL_ITEMS } from "./itemsGeneration";
import {
  calculateWeeklyExpenses,
  getWeeklyExpenseExtras,
} from "./weeklyExpenses";

export const RESALE_REFUND_RATIO = 0.5;
export const LIFESTYLE_DOWNGRADE_FOCUS_PENALTY = 10;

export type BuyShopItemErrorCode =
  | "notEnoughMoney"
  | "itemAlreadyOwned"
  | "higherLifestyleTierActive"
  | "itemNotFound";

export type SellShopItemErrorCode = "itemNotSellable" | "itemNotOwned";

export type ConsumeShopItemErrorCode = "itemIsNotConsumable" | "itemNotOwned";

export type BuyShopItemResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      costPaid: number;
      replacedLifestyleItem: PassiveItem | null;
    }
  | {
      ok: false;
      error: BuyShopItemErrorCode;
    };

export type SellShopItemResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      refund: number;
      focusPenaltyApplied: number;
      isLifestyleDowngrade: boolean;
    }
  | {
      ok: false;
      error: SellShopItemErrorCode;
    };

export type ConsumeShopItemResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      energyDelta: number;
      focusDelta: number;
      remainingQuantity: number;
    }
  | {
      ok: false;
      error: ConsumeShopItemErrorCode;
    };

export function getItemResaleValue(item: Pick<PassiveItem, "cost">): number {
  return Math.floor(item.cost * RESALE_REFUND_RATIO);
}

function resolveEffectiveCatalog(
  item: PassiveItem,
  catalog?: readonly PassiveItem[],
): readonly PassiveItem[] {
  if (catalog) {
    return catalog;
  }
  return ALL_ITEMS.some((entry) => entry.id === item.id)
    ? ALL_ITEMS
    : [...ALL_ITEMS, item];
}

export function getActiveLifestyleItem(
  player: Pick<Player, "ownedPassiveItemsIds">,
  slot: LifestyleSlot,
  catalog: readonly PassiveItem[] = ALL_ITEMS,
): PassiveItem | null {
  const ownedSet = new Set(player.ownedPassiveItemsIds);
  let active: PassiveItem | null = null;
  for (const entry of catalog) {
    if (entry.lifestyleSlot === slot && ownedSet.has(entry.id)) {
      if (!active || entry.tier > active.tier) {
        active = entry;
      }
    }
  }
  return active;
}

export function buyShopItem<T extends CareerRunState>(
  state: T,
  item: ShopItem,
  catalog?: readonly PassiveItem[],
): BuyShopItemResult<T> {
  const { player } = state;

  if (player.money < item.cost) {
    return { ok: false, error: "notEnoughMoney" };
  }

  if (item.itemType === "passive") {
    if (player.ownedPassiveItemsIds.includes(item.id)) {
      return { ok: false, error: "itemAlreadyOwned" };
    }

    const effectiveCatalog = resolveEffectiveCatalog(item, catalog);
    let workingPlayer = player;
    let ownedIds = [...player.ownedPassiveItemsIds];
    let replacedLifestyleItem: PassiveItem | null = null;

    if (item.lifestyleSlot) {
      const currentSlotItem = getActiveLifestyleItem(
        player,
        item.lifestyleSlot,
        effectiveCatalog,
      );

      if (currentSlotItem) {
        if (currentSlotItem.tier > item.tier) {
          return { ok: false, error: "higherLifestyleTierActive" };
        }
        workingPlayer = revertPassiveItemEffectsFromPlayer(
          workingPlayer,
          currentSlotItem,
        );
        ownedIds = ownedIds.filter((id) => id !== currentSlotItem.id);
        replacedLifestyleItem = currentSlotItem;
      }
    }

    const updatedPlayer = applyItemEffectsToPlayer(workingPlayer, item);
    const nextPlayer: Player = {
      ...updatedPlayer,
      money: updatedPlayer.money - item.cost,
      ownedPassiveItemsIds: [...ownedIds, item.id],
    };

    return {
      ok: true,
      state: {
        ...state,
        player: nextPlayer,
        weeklyExpenses: calculateWeeklyExpenses(
        nextPlayer,
        effectiveCatalog,
        getWeeklyExpenseExtras(state, state.currentWeek + 1),
      ),
      },
      costPaid: item.cost,
      replacedLifestyleItem,
    };
  }

  const currentCount = player.ownedConsumableItems[item.id] ?? 0;
  return {
    ok: true,
    state: {
      ...state,
      player: {
        ...player,
        money: player.money - item.cost,
        ownedConsumableItems: {
          ...player.ownedConsumableItems,
          [item.id]: currentCount + 1,
        },
      },
    },
    costPaid: item.cost,
    replacedLifestyleItem: null,
  };
}

export function sellShopItem<T extends CareerRunState>(
  state: T,
  item: ShopItem,
  catalog?: readonly PassiveItem[],
): SellShopItemResult<T> {
  const { player } = state;

  if (item.itemType !== "passive") {
    return { ok: false, error: "itemNotSellable" };
  }

  if (!player.ownedPassiveItemsIds.includes(item.id)) {
    return { ok: false, error: "itemNotOwned" };
  }

  const effectiveCatalog = resolveEffectiveCatalog(item, catalog);
  const refund = getItemResaleValue(item);
  const revertedPlayer = revertPassiveItemEffectsFromPlayer(player, item);
  const isLifestyleDowngrade = item.lifestyleSlot !== undefined;

  let nextFocus = revertedPlayer.currentFocus;
  let focusPenaltyApplied = 0;

  if (isLifestyleDowngrade && revertedPlayer.currentFocus > 0) {
    nextFocus = Math.max(
      1,
      revertedPlayer.currentFocus - LIFESTYLE_DOWNGRADE_FOCUS_PENALTY,
    );
    focusPenaltyApplied = revertedPlayer.currentFocus - nextFocus;
  }

  const nextPlayer: Player = {
    ...revertedPlayer,
    money: revertedPlayer.money + refund,
    currentFocus: nextFocus,
    ownedPassiveItemsIds: player.ownedPassiveItemsIds.filter(
      (id) => id !== item.id,
    ),
  };

  return {
    ok: true,
    state: {
      ...state,
      player: nextPlayer,
      weeklyExpenses: calculateWeeklyExpenses(
        nextPlayer,
        effectiveCatalog,
        getWeeklyExpenseExtras(state, state.currentWeek + 1),
      ),
    },
    refund,
    focusPenaltyApplied,
    isLifestyleDowngrade,
  };
}

export function consumeShopItem<T extends CareerRunState>(
  state: T,
  item: ShopItem,
): ConsumeShopItemResult<T> {
  const { player } = state;

  if (item.itemType !== "consumable") {
    return { ok: false, error: "itemIsNotConsumable" };
  }

  const currentCount = player.ownedConsumableItems[item.id] ?? 0;
  if (currentCount <= 0) {
    return { ok: false, error: "itemNotOwned" };
  }

  const updatedPlayer = applyItemEffectsToPlayer(player, item);
  const energyDelta = updatedPlayer.currentEnergy - player.currentEnergy;
  const focusDelta = updatedPlayer.currentFocus - player.currentFocus;

  const remainingQuantity = currentCount - 1;
  const nextConsumables = { ...player.ownedConsumableItems };
  if (remainingQuantity <= 0) {
    delete nextConsumables[item.id];
  } else {
    nextConsumables[item.id] = remainingQuantity;
  }

  return {
    ok: true,
    state: {
      ...state,
      player: {
        ...updatedPlayer,
        ownedConsumableItems: nextConsumables,
      },
    },
    energyDelta,
    focusDelta,
    remainingQuantity,
  };
}

/**
 * Undoes a resale within the Undo window: re-buys the item at its refund price,
 * so the money nets to zero, and restores the one-time Focus penalty.
 */
export function undoSellShopItem<T extends CareerRunState>(
  state: T,
  item: PassiveItem,
  refund: number,
  focusPenaltyApplied: number,
  catalog?: readonly PassiveItem[],
): BuyShopItemResult<T> {
  if (state.player.ownedPassiveItemsIds.includes(item.id)) {
    return { ok: false, error: "itemAlreadyOwned" };
  }

  const result = buyShopItem(state, { ...item, cost: refund }, catalog);
  if (!result.ok) {
    return result;
  }

  const restoredFocus = Math.min(
    result.state.player.focusMax,
    result.state.player.currentFocus + focusPenaltyApplied,
  );

  return {
    ...result,
    state: {
      ...result.state,
      player: { ...result.state.player, currentFocus: restoredFocus },
    },
  };
}
