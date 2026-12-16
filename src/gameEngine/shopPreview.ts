import type { CareerRunState } from "./initialRun";
import type { PassiveItem, ShopItem } from "./interfaces/Item";
import type { Player } from "./interfaces/Player";
import { ALL_ITEMS } from "./itemsGeneration";
import {
  buyShopItem,
  consumeShopItem,
  sellShopItem,
  type BuyShopItemErrorCode,
  type SellShopItemErrorCode,
} from "./shopEngine";
import {
  calculateWeeklyExpenseBreakdown,
  getWeeklyExpenseExtras,
} from "./weeklyExpenses";

export type ShopPreviewStatKey =
  | "focusMax"
  | "energyMax"
  | "focusRecovery"
  | "energyRecovery"
  | "programmingSkills"
  | "softSkills"
  | "learningSkills"
  | "currentFocus"
  | "currentEnergy";

const PASSIVE_PREVIEW_STAT_KEYS: readonly (keyof Pick<
  Player,
  | "focusMax"
  | "energyMax"
  | "focusRecovery"
  | "energyRecovery"
  | "programmingSkills"
  | "softSkills"
  | "learningSkills"
>)[] = [
  "energyMax",
  "energyRecovery",
  "focusMax",
  "focusRecovery",
  "programmingSkills",
  "softSkills",
  "learningSkills",
];

export interface StatDeltaPreview {
  statKey: ShopPreviewStatKey;
  before: number;
  after: number;
  delta: number;
  /** Optional ceiling for bar rendering (e.g. energyMax / focusMax for consumables). */
  max?: number;
}

export interface PurchasePreview {
  canPurchase: boolean;
  error: BuyShopItemErrorCode | null;
  itemType: ShopItem["itemType"];
  cost: number;
  moneyBefore: number;
  moneyAfter: number;
  weeklyIncome: number;
  weeklyUpkeepBefore: number;
  weeklyUpkeepAfter: number;
  weeklyExpensesBefore: number;
  weeklyExpensesAfter: number;
  weeklyNetCashBefore: number;
  weeklyNetCashAfter: number;
  replacedLifestyleItem: PassiveItem | null;
  /** Actual stat changes applied immediately on purchase (passive items). */
  statDeltas: StatDeltaPreview[];
  /** For consumables: bag quantity before and after purchase. */
  bagQuantityBefore: number;
  bagQuantityAfter: number;
  /** For consumables: immediate effect preview if consumed right now. */
  consumeEffectDeltas: StatDeltaPreview[];
}

export interface SellPreview {
  canSell: boolean;
  error: SellShopItemErrorCode | null;
  refund: number;
  moneyBefore: number;
  moneyAfter: number;
  weeklyIncome: number;
  weeklyUpkeepBefore: number;
  weeklyUpkeepAfter: number;
  weeklyExpensesBefore: number;
  weeklyExpensesAfter: number;
  weeklyNetCashBefore: number;
  weeklyNetCashAfter: number;
  isLifestyleDowngrade: boolean;
  focusPenaltyApplied: number;
  /** Reverted stat changes (negative deltas for lost bonuses). */
  lostStats: StatDeltaPreview[];
}

export interface ShopSummary {
  baseExpenses: number;
  totalWeeklyUpkeep: number;
  totalWeeklyExpenses: number;
  weeklyIncome: number;
  weeklyNetCash: number;
  ownedPassiveCount: number;
  totalPassiveCount: number;
  ownedConsumableCount: number;
}

function getWeeklyIncome(state: CareerRunState): number {
  return state.currentJob?.salary ?? 0;
}

function resolveCatalog(
  item: ShopItem,
  catalog?: readonly PassiveItem[],
): readonly PassiveItem[] {
  if (catalog) {
    return catalog;
  }
  if (
    item.itemType === "passive" &&
    !ALL_ITEMS.some((entry) => entry.id === item.id)
  ) {
    return [...ALL_ITEMS, item];
  }
  return ALL_ITEMS;
}

function computePassiveStatDeltas(
  before: Player,
  after: Player,
): StatDeltaPreview[] {
  const deltas: StatDeltaPreview[] = [];
  for (const key of PASSIVE_PREVIEW_STAT_KEYS) {
    const prev = before[key];
    const next = after[key];
    const delta = next - prev;
    if (delta !== 0) {
      deltas.push({
        statKey: key,
        before: prev,
        after: next,
        delta,
      });
    }
  }
  return deltas;
}

function computeConsumableEffectDeltas(
  postBuyState: CareerRunState,
  item: Extract<ShopItem, { itemType: "consumable" }>,
): StatDeltaPreview[] {
  const consumed = consumeShopItem(postBuyState, item);
  if (!consumed.ok) {
    return [];
  }

  const deltas: StatDeltaPreview[] = [];
  if (item.consumeEffect.currentEnergy !== undefined) {
    const before = postBuyState.player.currentEnergy;
    const after = consumed.state.player.currentEnergy;
    deltas.push({
      statKey: "currentEnergy",
      before,
      after,
      delta: after - before,
      max: postBuyState.player.energyMax,
    });
  }
  if (item.consumeEffect.currentFocus !== undefined) {
    const before = postBuyState.player.currentFocus;
    const after = consumed.state.player.currentFocus;
    deltas.push({
      statKey: "currentFocus",
      before,
      after,
      delta: after - before,
      max: postBuyState.player.focusMax,
    });
  }
  return deltas;
}

/**
 * Pure preview of purchasing a shop item, reusing `buyShopItem` and
 * `calculateWeeklyExpenseBreakdown` so modal numbers can never drift from engine rules.
 */
export function getPurchasePreview(
  state: CareerRunState,
  item: ShopItem,
  catalog?: readonly PassiveItem[],
): PurchasePreview {
  const effectiveCatalog = resolveCatalog(item, catalog);
  const extras = getWeeklyExpenseExtras(state, state.currentWeek + 1);
  const weeklyIncome = getWeeklyIncome(state);
  const expensesBefore = calculateWeeklyExpenseBreakdown(
    state.player,
    effectiveCatalog,
    extras,
  );
  const weeklyNetCashBefore = weeklyIncome - expensesBefore.totalExpenses;
  const bagQuantityBefore =
    item.itemType === "consumable"
      ? (state.player.ownedConsumableItems[item.id] ?? 0)
      : 0;

  const result = buyShopItem(state, item, effectiveCatalog);
  if (!result.ok) {
    return {
      canPurchase: false,
      error: result.error,
      itemType: item.itemType,
      cost: item.cost,
      moneyBefore: state.player.money,
      moneyAfter: state.player.money,
      weeklyIncome,
      weeklyUpkeepBefore: expensesBefore.weeklyUpkeep,
      weeklyUpkeepAfter: expensesBefore.weeklyUpkeep,
      weeklyExpensesBefore: expensesBefore.totalExpenses,
      weeklyExpensesAfter: expensesBefore.totalExpenses,
      weeklyNetCashBefore,
      weeklyNetCashAfter: weeklyNetCashBefore,
      replacedLifestyleItem: null,
      statDeltas: [],
      bagQuantityBefore,
      bagQuantityAfter: bagQuantityBefore,
      consumeEffectDeltas: [],
    };
  }

  const expensesAfter = calculateWeeklyExpenseBreakdown(
    result.state.player,
    effectiveCatalog,
    extras,
  );
  const weeklyNetCashAfter = weeklyIncome - expensesAfter.totalExpenses;

  const statDeltas =
    item.itemType === "passive"
      ? computePassiveStatDeltas(state.player, result.state.player)
      : [];

  const bagQuantityAfter =
    item.itemType === "consumable"
      ? (result.state.player.ownedConsumableItems[item.id] ?? 0)
      : 0;

  const consumeEffectDeltas =
    item.itemType === "consumable"
      ? computeConsumableEffectDeltas(result.state, item)
      : [];

  return {
    canPurchase: true,
    error: null,
    itemType: item.itemType,
    cost: result.costPaid,
    moneyBefore: state.player.money,
    moneyAfter: result.state.player.money,
    weeklyIncome,
    weeklyUpkeepBefore: expensesBefore.weeklyUpkeep,
    weeklyUpkeepAfter: expensesAfter.weeklyUpkeep,
    weeklyExpensesBefore: expensesBefore.totalExpenses,
    weeklyExpensesAfter: expensesAfter.totalExpenses,
    weeklyNetCashBefore,
    weeklyNetCashAfter,
    replacedLifestyleItem: result.replacedLifestyleItem,
    statDeltas,
    bagQuantityBefore,
    bagQuantityAfter,
    consumeEffectDeltas,
  };
}

/**
 * Pure preview of selling an owned passive item, reusing `sellShopItem` and
 * `calculateWeeklyExpenseBreakdown`.
 */
export function getSellPreview(
  state: CareerRunState,
  item: ShopItem,
  catalog?: readonly PassiveItem[],
): SellPreview {
  const effectiveCatalog = resolveCatalog(item, catalog);
  const extras = getWeeklyExpenseExtras(state, state.currentWeek + 1);
  const weeklyIncome = getWeeklyIncome(state);
  const expensesBefore = calculateWeeklyExpenseBreakdown(
    state.player,
    effectiveCatalog,
    extras,
  );
  const weeklyNetCashBefore = weeklyIncome - expensesBefore.totalExpenses;

  const result = sellShopItem(state, item, effectiveCatalog);
  if (!result.ok) {
    return {
      canSell: false,
      error: result.error,
      refund: 0,
      moneyBefore: state.player.money,
      moneyAfter: state.player.money,
      weeklyIncome,
      weeklyUpkeepBefore: expensesBefore.weeklyUpkeep,
      weeklyUpkeepAfter: expensesBefore.weeklyUpkeep,
      weeklyExpensesBefore: expensesBefore.totalExpenses,
      weeklyExpensesAfter: expensesBefore.totalExpenses,
      weeklyNetCashBefore,
      weeklyNetCashAfter: weeklyNetCashBefore,
      isLifestyleDowngrade: false,
      focusPenaltyApplied: 0,
      lostStats: [],
    };
  }

  const expensesAfter = calculateWeeklyExpenseBreakdown(
    result.state.player,
    effectiveCatalog,
    extras,
  );
  const weeklyNetCashAfter = weeklyIncome - expensesAfter.totalExpenses;
  const lostStats = computePassiveStatDeltas(state.player, result.state.player);

  return {
    canSell: true,
    error: null,
    refund: result.refund,
    moneyBefore: state.player.money,
    moneyAfter: result.state.player.money,
    weeklyIncome,
    weeklyUpkeepBefore: expensesBefore.weeklyUpkeep,
    weeklyUpkeepAfter: expensesAfter.weeklyUpkeep,
    weeklyExpensesBefore: expensesBefore.totalExpenses,
    weeklyExpensesAfter: expensesAfter.totalExpenses,
    weeklyNetCashBefore,
    weeklyNetCashAfter,
    isLifestyleDowngrade: result.isLifestyleDowngrade,
    focusPenaltyApplied: result.focusPenaltyApplied,
    lostStats,
  };
}

/**
 * Summary bar metrics for the Shop screen.
 */
export function getShopSummary(
  state: CareerRunState,
  catalog: readonly PassiveItem[] = ALL_ITEMS,
): ShopSummary {
  const extras = getWeeklyExpenseExtras(state, state.currentWeek + 1);
  const breakdown = calculateWeeklyExpenseBreakdown(
    state.player,
    catalog,
    extras,
  );
  const weeklyIncome = getWeeklyIncome(state);
  const ownedConsumableCount = Object.values(
    state.player.ownedConsumableItems,
  ).reduce((sum, qty) => sum + (qty > 0 ? qty : 0), 0);

  return {
    baseExpenses: breakdown.baseExpenses,
    totalWeeklyUpkeep: breakdown.weeklyUpkeep,
    totalWeeklyExpenses: breakdown.totalExpenses,
    weeklyIncome,
    weeklyNetCash: weeklyIncome - breakdown.totalExpenses,
    ownedPassiveCount: state.player.ownedPassiveItemsIds.length,
    totalPassiveCount: catalog.length,
    ownedConsumableCount,
  };
}
