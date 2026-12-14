export type ItemCategory =
  | "focus"
  | "energy"
  | "programming"
  | "soft"
  | "learning"
  | "lifestyle"
  | "consumable";

export type LifestyleSlot = "housing" | "commute";

export interface ItemBase {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  imgSrc: string;
  cost: number;
  tier: number;
}

export interface PassiveItem extends ItemBase {
  itemType: "passive";
  weeklyUpkeep?: number;
  lifestyleSlot?: LifestyleSlot;
  statImpact: {
    focusMax?: number;
    energyMax?: number;
    focusRecovery?: number;
    energyRecovery?: number;
    programmingSkills?: number;
    softSkills?: number;
    learningSkills?: number;
    // jobProgressBonus?: number;
    // courseProgressBonus?: number;
  };
}

export interface ConsumableItem extends ItemBase {
  itemType: "consumable";
  consumeEffect: {
    currentFocus?: number;
    currentEnergy?: number;
    // jobProgressBonus?: number;
    // courseProgressBonus?: number;
  };
}

export type ShopItem = PassiveItem | ConsumableItem;
