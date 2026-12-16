import { BASE_WEEKLY_LIVING_EXPENSES } from "./initialRun";
import type { CareerRunState } from "./initialRun";
import { runModifiers, sumTimedUpkeeps } from "./runSetup";
import type { PassiveItem } from "./interfaces/Item";
import type { Player } from "./interfaces/Player";
import { ALL_ITEMS } from "./itemsGeneration";
import { getEffectiveWeeklyUpkeep } from "./perks";

export interface WeeklyExpenseBreakdown {
  baseExpenses: number;
  weeklyUpkeep: number;
  totalExpenses: number;
}

export function calculateWeeklyUpkeep(
  player: Pick<Player, "ownedPassiveItemsIds"> &
    Partial<Pick<Player, "acquiredPerks">>,
  catalog: readonly PassiveItem[] = ALL_ITEMS,
): number {
  if (player.ownedPassiveItemsIds.length === 0) {
    return 0;
  }

  const catalogById = new Map<string, PassiveItem>();
  for (const item of catalog) {
    catalogById.set(item.id, item);
  }

  let upkeep = 0;
  const countedIds = new Set<string>();
  for (const itemId of player.ownedPassiveItemsIds) {
    if (countedIds.has(itemId)) continue;
    countedIds.add(itemId);

    const item = catalogById.get(itemId);
    const itemUpkeep = item?.weeklyUpkeep;
    if (
      typeof itemUpkeep === "number" &&
      Number.isFinite(itemUpkeep) &&
      itemUpkeep > 0
    ) {
      upkeep += itemUpkeep;
    }
  }

  return getEffectiveWeeklyUpkeep(
    { acquiredPerks: player.acquiredPerks ?? [] },
    upkeep,
  );
}

export interface WeeklyExpenseExtras {
  /** Extra living expenses (Inflation). */
  livingExpensesSurcharge?: number;
  /** Sum of active timed upkeeps (student loans). */
  timedUpkeepTotal?: number;
}

/** Run-scoped expense extras for the Week about to be charged. */
export function getWeeklyExpenseExtras(
  state: Pick<CareerRunState, "activeModifiers" | "timedUpkeeps">,
  week: number,
): WeeklyExpenseExtras {
  return {
    livingExpensesSurcharge:
      runModifiers(state).livingExpensesSurcharge(week),
    timedUpkeepTotal: sumTimedUpkeeps(state.timedUpkeeps),
  };
}

export function calculateWeeklyExpenseBreakdown(
  player: Pick<Player, "ownedPassiveItemsIds"> &
    Partial<Pick<Player, "acquiredPerks">>,
  catalog: readonly PassiveItem[] = ALL_ITEMS,
  extras?: WeeklyExpenseExtras,
): WeeklyExpenseBreakdown {
  const baseExpenses =
    BASE_WEEKLY_LIVING_EXPENSES + (extras?.livingExpensesSurcharge ?? 0);
  const weeklyUpkeep =
    calculateWeeklyUpkeep(player, catalog) + (extras?.timedUpkeepTotal ?? 0);
  return {
    baseExpenses,
    weeklyUpkeep,
    totalExpenses: baseExpenses + weeklyUpkeep,
  };
}

export function calculateWeeklyExpenses(
  player: Pick<Player, "ownedPassiveItemsIds"> &
    Partial<Pick<Player, "acquiredPerks">>,
  catalog: readonly PassiveItem[] = ALL_ITEMS,
  extras?: WeeklyExpenseExtras,
): number {
  return calculateWeeklyExpenseBreakdown(player, catalog, extras).totalExpenses;
}
