import type { ShopItem } from "../../gameEngine/interfaces/Item";
import {
  buyShopItem as buyShopItemTransition,
  consumeShopItem as consumeShopItemTransition,
  sellShopItem as sellShopItemTransition,
} from "../../gameEngine/shopEngine";
import { checkImmediateCareerGoalVictory } from "../../gameEngine/careerLifecycle";
import type {
  BuyItemActionResult,
  ConsumeItemActionResult,
  SellItemActionResult,
} from "../actionResults";
import {
  notifyThemeUnlocks,
  toThemeUnlockPatch,
  type GameSliceCreator,
} from "./shared";
import { emitFeedback } from "../../feedback/feedbackBus";

/** Shop actions: buying, reselling and consuming items. */
export interface ShopSlice {
  buyItem: (shopItem: ShopItem) => BuyItemActionResult;
  sellItem: (shopItem: ShopItem) => SellItemActionResult;
  consumeItem: (shopItem: ShopItem) => ConsumeItemActionResult;
}

export const createShopSlice: GameSliceCreator<ShopSlice> = (set, get) => ({
  buyItem: (shopItem: ShopItem): BuyItemActionResult => {
    const result = buyShopItemTransition(get(), shopItem);
    if (!result.ok) {
      emitFeedback([{ type: "error", code: result.error }]);
      return { success: false, error: result.error };
    }
    const { patch, newlyUnlocked } = toThemeUnlockPatch(result.state);
    set(patch);
    notifyThemeUnlocks(newlyUnlocked);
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
    const { patch, newlyUnlocked } = toThemeUnlockPatch(checked.state);
    set(patch);
    notifyThemeUnlocks(newlyUnlocked);
    emitFeedback([{ type: "sale", itemName: shopItem.name, refund: result.refund }]);
    return {
      success: true,
      refund: result.refund,
      focusPenaltyApplied: result.focusPenaltyApplied,
      isLifestyleDowngrade: result.isLifestyleDowngrade,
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
