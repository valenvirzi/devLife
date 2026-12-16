import type { ShopItem } from "../../gameEngine/interfaces/Item";
import {
  buyShopItem as buyShopItemTransition,
  consumeShopItem as consumeShopItemTransition,
  sellShopItem as sellShopItemTransition,
  undoSellShopItem as undoSellShopItemTransition,
} from "../../gameEngine/shopEngine";
import { ALL_ITEMS } from "../../gameEngine/itemsGeneration";
import { checkImmediateCareerGoalVictory } from "../../gameEngine/careerLifecycle";
import type {
  BuyItemActionResult,
  ConsumeItemActionResult,
  SellItemActionResult,
} from "../actionResults";
import {
  notifyAchievementUnlocks,
  toAchievementPatch,
  type GameSliceCreator,
} from "./shared";
import { emitFeedback } from "../../feedback/feedbackBus";

/** Shop actions: buying, reselling and consuming items. */
export interface ShopSlice {
  buyItem: (shopItem: ShopItem) => BuyItemActionResult;
  sellItem: (shopItem: ShopItem) => SellItemActionResult;
  consumeItem: (shopItem: ShopItem) => ConsumeItemActionResult;
  undoSale: (sale: UndoSaleInput) => BuyItemActionResult;
}

/** What a sale notification needs to reverse the sale within its Undo window. */
export interface UndoSaleInput {
  shopItemId: string;
  refund: number;
  focusPenaltyApplied: number;
}

export const createShopSlice: GameSliceCreator<ShopSlice> = (set, get) => ({
  buyItem: (shopItem: ShopItem): BuyItemActionResult => {
    const result = buyShopItemTransition(get(), shopItem);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const { patch, newlyUnlocked } = toAchievementPatch(result.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    emitFeedback([{ type: "purchase", itemName: shopItem.name, cost: result.costPaid }]);
    return {
      success: true,
      costPaid: result.costPaid,
      replacedLifestyleItem: result.replacedLifestyleItem,
    };
  },

  sellItem: (shopItem: ShopItem): SellItemActionResult => {
    const result = sellShopItemTransition(get(), shopItem);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const checked = checkImmediateCareerGoalVictory(result.state);
    const { patch, newlyUnlocked } = toAchievementPatch(checked.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    emitFeedback([
      {
        type: "sale",
        shopItemId: shopItem.id,
        itemName: shopItem.name,
        refund: result.refund,
        focusPenaltyApplied: result.focusPenaltyApplied,
        isLifestyleDowngrade: result.isLifestyleDowngrade,
      },
    ]);
    return {
      success: true,
      refund: result.refund,
      focusPenaltyApplied: result.focusPenaltyApplied,
      isLifestyleDowngrade: result.isLifestyleDowngrade,
    };
  },

  undoSale: (sale: UndoSaleInput): BuyItemActionResult => {
    const item = ALL_ITEMS.find((entry) => entry.id === sale.shopItemId);
    if (!item) {
      emitFeedback([{ type: "error", code: "itemNotFound" }]);
      return { success: false, error: "itemNotFound" };
    }
    const result = undoSellShopItemTransition(
      get(),
      item,
      sale.refund,
      sale.focusPenaltyApplied,
    );
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const { patch, newlyUnlocked } = toAchievementPatch(result.state);
    set(patch);
    notifyAchievementUnlocks(newlyUnlocked);
    emitFeedback([{ type: "saleUndone", itemName: item.name }]);
    return {
      success: true,
      costPaid: result.costPaid,
      replacedLifestyleItem: result.replacedLifestyleItem,
    };
  },

  consumeItem: (shopItem: ShopItem): ConsumeItemActionResult => {
    const result = consumeShopItemTransition(get(), shopItem);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    set({ player: result.state.player });
    emitFeedback([
      { type: "consume", itemName: shopItem.name, energyDelta: result.energyDelta, focusDelta: result.focusDelta },
      { type: "statDelta", stat: "energy", amount: result.energyDelta },
      { type: "statDelta", stat: "focus", amount: result.focusDelta },
    ]);
    return {
      success: true,
      energyDelta: result.energyDelta,
      focusDelta: result.focusDelta,
      remainingQuantity: result.remainingQuantity,
    };
  },
});
