import type { CareerRunState } from "./initialRun";
import type { Job } from "./interfaces/Job";
import type {
  AggregatedPerkEffects,
  PerkBucket,
  PerkDefinition,
  PerkEffectModifiers,
  PerkRarity,
  PerkStatModifiers,
} from "./interfaces/Perk";
import type { Player } from "./interfaces/Player";
import { clampStatValue } from "./playerStatsFunctions";

export const PERK_DRAFT_SIZE = 3;
export const MIN_WORK_ENERGY_COST = 5;
export const MAX_CRIT_CHANCE = 0.6;
export const MAX_JOB_EXPIRATION_REDUCTION = 0.2;

export const PERK_RARITY_WEIGHTS: Readonly<Record<PerkRarity, number>> = {
  common: 70,
  rare: 30,
};

function makePerk(config: {
  id: string;
  bucket: PerkBucket;
  rarity: PerkRarity;
  maxStacks: number;
  statModifiers?: PerkStatModifiers;
  effectModifiers?: PerkEffectModifiers;
}): PerkDefinition {
  return {
    ...config,
    nameKey: `perks:pool.${config.id}.name`,
    descriptionKey: `perks:pool.${config.id}.description`,
    effectSummaryKey: `perks:pool.${config.id}.effectSummary`,
  };
}

export const PERKS_POOL: readonly PerkDefinition[] = [
  // --- Bucket 1: Vitals & Growth (6) ---
  makePerk({
    id: "deep_reserves",
    bucket: "vitalsGrowth",
    rarity: "common",
    maxStacks: 3,
    statModifiers: { energyMax: 15 },
  }),
  makePerk({
    id: "iron_will",
    bucket: "vitalsGrowth",
    rarity: "common",
    maxStacks: 3,
    statModifiers: { focusMax: 15 },
  }),
  makePerk({
    id: "second_wind",
    bucket: "vitalsGrowth",
    rarity: "common",
    maxStacks: 3,
    statModifiers: { energyRecovery: 4 },
  }),
  makePerk({
    id: "zen_routine",
    bucket: "vitalsGrowth",
    rarity: "common",
    maxStacks: 3,
    statModifiers: { focusRecovery: 4 },
  }),
  makePerk({
    id: "code_craftsman",
    bucket: "vitalsGrowth",
    rarity: "common",
    maxStacks: 3,
    statModifiers: { programmingSkills: 4, softSkills: 2 },
  }),
  makePerk({
    id: "polymath_mind",
    bucket: "vitalsGrowth",
    rarity: "rare",
    maxStacks: 2,
    statModifiers: { learningSkills: 4 },
    effectModifiers: { xpGainBonusPercent: 0.15 },
  }),

  // --- Bucket 2: Career Market (6) ---
  makePerk({
    id: "relentless_hunter",
    bucket: "careerMarket",
    rarity: "common",
    maxStacks: 3,
    statModifiers: { maxJobSearchTries: 1 },
  }),
  makePerk({
    id: "wide_net",
    bucket: "careerMarket",
    rarity: "common",
    maxStacks: 3,
    statModifiers: { maxJobSearchResults: 1 },
  }),
  makePerk({
    id: "curated_feed",
    bucket: "careerMarket",
    rarity: "common",
    maxStacks: 3,
    statModifiers: { goodFitChance: 0.15 },
  }),
  makePerk({
    id: "organized_tracker",
    bucket: "careerMarket",
    rarity: "common",
    maxStacks: 2,
    statModifiers: { bookmarkedJobsLimit: 3 },
  }),
  makePerk({
    id: "recruiter_rapport",
    bucket: "careerMarket",
    rarity: "common",
    maxStacks: 2,
    statModifiers: { jobExpirationReductionFactor: 0.1 },
  }),
  makePerk({
    id: "headhunter_magnet",
    bucket: "careerMarket",
    rarity: "rare",
    maxStacks: 1,
    statModifiers: {
      maxJobSearchTries: 1,
      maxJobSearchResults: 1,
      goodFitChance: 0.15,
    },
  }),

  // --- Bucket 3: Luck & Efficiency (6) ---
  makePerk({
    id: "lucky_break",
    bucket: "luckEfficiency",
    rarity: "rare",
    maxStacks: 2,
    effectModifiers: { critChance: 0.2 },
  }),
  makePerk({
    id: "negotiator",
    bucket: "luckEfficiency",
    rarity: "rare",
    maxStacks: 2,
    effectModifiers: {
      interviewOddsBonusPercent: 10,
      promotionOddsBonusPercent: 12,
    },
  }),
  makePerk({
    id: "flow_state",
    bucket: "luckEfficiency",
    rarity: "rare",
    maxStacks: 2,
    effectModifiers: { workEnergyCostReduction: 4 },
  }),
  makePerk({
    id: "stress_buffer",
    bucket: "luckEfficiency",
    rarity: "common",
    maxStacks: 2,
    effectModifiers: { jobStressReduction: 3 },
  }),
  makePerk({
    id: "fast_learner",
    bucket: "luckEfficiency",
    rarity: "common",
    maxStacks: 2,
    statModifiers: { learningSkills: 2 },
    effectModifiers: { xpGainBonusPercent: 0.1 },
  }),
  makePerk({
    id: "salary_savvy",
    bucket: "luckEfficiency",
    rarity: "common",
    maxStacks: 2,
    effectModifiers: { salaryBoostPercent: 0.08 },
  }),
];

const PERKS_BY_ID = new Map<string, PerkDefinition>(
  PERKS_POOL.map((perk) => [perk.id, perk]),
);

export function getPerkById(perkId: string): PerkDefinition | undefined {
  return PERKS_BY_ID.get(perkId);
}

export function getPerkStackCount(
  player: Pick<Player, "acquiredPerks">,
  perkId: string,
): number {
  const perks = player.acquiredPerks ?? [];
  let count = 0;
  for (const id of perks) {
    if (id === perkId) {
      count += 1;
    }
  }
  return count;
}

export function getAcquiredPerkStacks(
  player: Pick<Player, "acquiredPerks">,
): Array<{ perk: PerkDefinition; stacks: number }> {
  const counts = new Map<string, number>();
  for (const id of player.acquiredPerks ?? []) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  const result: Array<{ perk: PerkDefinition; stacks: number }> = [];
  for (const [id, stacks] of counts.entries()) {
    const perk = getPerkById(id);
    if (perk) {
      result.push({ perk, stacks });
    }
  }
  return result;
}

export function getEligiblePerks(
  player: Pick<Player, "acquiredPerks">,
  pool: readonly PerkDefinition[] = PERKS_POOL,
): PerkDefinition[] {
  return pool.filter(
    (perk) => getPerkStackCount(player, perk.id) < perk.maxStacks,
  );
}

export function getAggregatedPerkEffects(
  player: Pick<Player, "acquiredPerks">,
): AggregatedPerkEffects {
  const aggregated: AggregatedPerkEffects = {
    xpGainBonusPercent: 0,
    critChance: 0,
    interviewOddsBonusPercent: 0,
    promotionOddsBonusPercent: 0,
    workEnergyCostReduction: 0,
    jobStressReduction: 0,
    salaryBoostPercent: 0,
  };

  for (const perkId of player.acquiredPerks ?? []) {
    const perk = getPerkById(perkId);
    const mods = perk?.effectModifiers;
    if (!mods) continue;

    if (mods.xpGainBonusPercent) {
      aggregated.xpGainBonusPercent += mods.xpGainBonusPercent;
    }
    if (mods.critChance) {
      aggregated.critChance += mods.critChance;
    }
    if (mods.interviewOddsBonusPercent) {
      aggregated.interviewOddsBonusPercent += mods.interviewOddsBonusPercent;
    }
    if (mods.promotionOddsBonusPercent) {
      aggregated.promotionOddsBonusPercent += mods.promotionOddsBonusPercent;
    }
    if (mods.workEnergyCostReduction) {
      aggregated.workEnergyCostReduction += mods.workEnergyCostReduction;
    }
    if (mods.jobStressReduction) {
      aggregated.jobStressReduction += mods.jobStressReduction;
    }
    if (mods.salaryBoostPercent) {
      aggregated.salaryBoostPercent += mods.salaryBoostPercent;
    }
  }

  aggregated.xpGainBonusPercent =
    Math.round(aggregated.xpGainBonusPercent * 1000) / 1000;
  aggregated.critChance = Math.min(
    MAX_CRIT_CHANCE,
    Math.round(aggregated.critChance * 1000) / 1000,
  );
  aggregated.salaryBoostPercent =
    Math.round(aggregated.salaryBoostPercent * 1000) / 1000;

  return aggregated;
}

export function getEffectiveWorkEnergyCost(
  player: Pick<Player, "acquiredPerks">,
  baseCost: number,
): number {
  const safeBase = Math.max(0, baseCost);
  if (safeBase === 0) return 0;

  const { workEnergyCostReduction } = getAggregatedPerkEffects(player);
  if (workEnergyCostReduction <= 0) {
    return safeBase;
  }

  const reduced = safeBase - workEnergyCostReduction;
  return Math.min(safeBase, Math.max(MIN_WORK_ENERGY_COST, reduced));
}

export function getEffectiveWeeklySalary(
  player: Pick<Player, "acquiredPerks">,
  currentJob: Pick<Job, "salary"> | null,
): number {
  if (!currentJob || currentJob.salary <= 0) {
    return 0;
  }

  const { salaryBoostPercent } = getAggregatedPerkEffects(player);
  if (salaryBoostPercent <= 0) {
    return currentJob.salary;
  }

  return Math.round(currentJob.salary * (1 + salaryBoostPercent));
}

export function getEffectiveJobFocusStress(
  player: Pick<Player, "acquiredPerks">,
  currentJob: Pick<Job, "statImpact"> | null,
): number {
  const baseStress = Math.max(0, currentJob?.statImpact.focus ?? 0);
  if (baseStress === 0) return 0;

  const { jobStressReduction } = getAggregatedPerkEffects(player);
  return Math.max(0, baseStress - jobStressReduction);
}

export function applyPerkXpBonus(
  player: Pick<Player, "acquiredPerks">,
  baseXp: number,
): number {
  if (baseXp <= 0) return 0;
  const { xpGainBonusPercent } = getAggregatedPerkEffects(player);
  if (xpGainBonusPercent <= 0) return baseXp;
  return Math.max(baseXp + 1, Math.round(baseXp * (1 + xpGainBonusPercent)));
}

export interface LuckyBreakRollResult {
  wasCritical: boolean;
  critBonus: number;
}

export function rollLuckyBreakCrit(
  player: Pick<Player, "acquiredPerks">,
  baseProgress: number,
  rng: () => number = Math.random,
): LuckyBreakRollResult {
  const { critChance } = getAggregatedPerkEffects(player);
  if (critChance <= 0 || baseProgress <= 0) {
    return { wasCritical: false, critBonus: 0 };
  }

  if (rng() < critChance) {
    return { wasCritical: true, critBonus: baseProgress };
  }

  return { wasCritical: false, critBonus: 0 };
}

export function generatePerkDraft(
  player: Pick<Player, "acquiredPerks">,
  rng: () => number = Math.random,
  count: number = PERK_DRAFT_SIZE,
  pool: readonly PerkDefinition[] = PERKS_POOL,
): PerkDefinition[] {
  const candidates = [...getEligiblePerks(player, pool)];
  const targetCount = Math.min(Math.max(0, count), candidates.length);
  const selected: PerkDefinition[] = [];

  for (let draw = 0; draw < targetCount; draw++) {
    const totalWeight = candidates.reduce(
      (sum, perk) => sum + PERK_RARITY_WEIGHTS[perk.rarity],
      0,
    );
    const normalizedRoll = Math.max(0, Math.min(0.9999999999, rng()));
    let threshold = normalizedRoll * totalWeight;

    let chosenIndex = candidates.length - 1;
    for (let i = 0; i < candidates.length; i++) {
      threshold -= PERK_RARITY_WEIGHTS[candidates[i].rarity];
      if (threshold < 0) {
        chosenIndex = i;
        break;
      }
    }

    const [chosen] = candidates.splice(chosenIndex, 1);
    selected.push(chosen);
  }

  return selected;
}

export type PerkDraftErrorCode =
  | "noPendingUpgrades"
  | "noEligiblePerks"
  | "unknownPerk"
  | "perkNotInDraft"
  | "perkMaxStacksReached";

export type OpenPerkDraftResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      draft: PerkDefinition[];
    }
  | {
      ok: false;
      error: Extract<
        PerkDraftErrorCode,
        "noPendingUpgrades" | "noEligiblePerks"
      >;
    };

export type SelectPerkResult<T extends CareerRunState = CareerRunState> =
  | {
      ok: true;
      state: T;
      perk: PerkDefinition;
      stackCount: number;
    }
  | {
      ok: false;
      error: PerkDraftErrorCode;
    };

export function openPerkDraft<T extends CareerRunState>(
  state: T,
  rng: () => number = Math.random,
): OpenPerkDraftResult<T> {
  if (state.player.pendingUpgrades <= 0) {
    return { ok: false, error: "noPendingUpgrades" };
  }

  if (state.pendingPerkDraft && state.pendingPerkDraft.length > 0) {
    const existingDraft = state.pendingPerkDraft
      .map((id) => getPerkById(id))
      .filter(
        (perk): perk is PerkDefinition =>
          perk !== undefined &&
          getPerkStackCount(state.player, perk.id) < perk.maxStacks,
      );

    if (existingDraft.length > 0) {
      return {
        ok: true,
        state,
        draft: existingDraft,
      };
    }
  }

  const draft = generatePerkDraft(state.player, rng);
  if (draft.length === 0) {
    return { ok: false, error: "noEligiblePerks" };
  }

  return {
    ok: true,
    draft,
    state: {
      ...state,
      pendingPerkDraft: draft.map((perk) => perk.id),
    },
  };
}

function applyPerkStatModifiers(
  player: Player,
  mods?: PerkStatModifiers,
): Player {
  if (!mods) {
    return player;
  }

  const nextEnergyMax = player.energyMax + (mods.energyMax ?? 0);
  const nextCurrentEnergy = mods.energyMax
    ? clampStatValue(player.currentEnergy + mods.energyMax, nextEnergyMax)
    : player.currentEnergy;

  const nextFocusMax = player.focusMax + (mods.focusMax ?? 0);
  const nextCurrentFocus = mods.focusMax
    ? clampStatValue(player.currentFocus + mods.focusMax, nextFocusMax)
    : player.currentFocus;

  const nextGoodFitChance = Math.min(
    1,
    Math.max(
      0,
      Math.round((player.goodFitChance + (mods.goodFitChance ?? 0)) * 100) /
        100,
    ),
  );

  const nextExpirationReduction = Math.min(
    MAX_JOB_EXPIRATION_REDUCTION,
    Math.max(
      0,
      Math.round(
        (player.jobExpirationReductionFactor +
          (mods.jobExpirationReductionFactor ?? 0)) *
          100,
      ) / 100,
    ),
  );

  return {
    ...player,
    energyMax: nextEnergyMax,
    currentEnergy: nextCurrentEnergy,
    focusMax: nextFocusMax,
    currentFocus: nextCurrentFocus,
    energyRecovery: player.energyRecovery + (mods.energyRecovery ?? 0),
    focusRecovery: player.focusRecovery + (mods.focusRecovery ?? 0),
    programmingSkills:
      player.programmingSkills + (mods.programmingSkills ?? 0),
    softSkills: player.softSkills + (mods.softSkills ?? 0),
    learningSkills: player.learningSkills + (mods.learningSkills ?? 0),
    maxJobSearchTries: player.maxJobSearchTries + (mods.maxJobSearchTries ?? 0),
    maxJobSearchResults:
      player.maxJobSearchResults + (mods.maxJobSearchResults ?? 0),
    goodFitChance: nextGoodFitChance,
    bookmarkedJobsLimit:
      player.bookmarkedJobsLimit + (mods.bookmarkedJobsLimit ?? 0),
    jobExpirationReductionFactor: nextExpirationReduction,
  };
}

export function selectPerk<T extends CareerRunState>(
  state: T,
  perkId: string,
): SelectPerkResult<T> {
  if (state.player.pendingUpgrades <= 0) {
    return { ok: false, error: "noPendingUpgrades" };
  }

  const perk = getPerkById(perkId);
  if (!perk) {
    return { ok: false, error: "unknownPerk" };
  }

  if (
    state.pendingPerkDraft !== null &&
    !state.pendingPerkDraft.includes(perkId)
  ) {
    return { ok: false, error: "perkNotInDraft" };
  }

  const currentStacks = getPerkStackCount(state.player, perkId);
  if (currentStacks >= perk.maxStacks) {
    return { ok: false, error: "perkMaxStacksReached" };
  }

  const updatedStatsPlayer = applyPerkStatModifiers(
    state.player,
    perk.statModifiers,
  );

  const nextPlayer: Player = {
    ...updatedStatsPlayer,
    acquiredPerks: [...(state.player.acquiredPerks ?? []), perk.id],
    pendingUpgrades: Math.max(0, state.player.pendingUpgrades - 1),
  };

  return {
    ok: true,
    perk,
    stackCount: currentStacks + 1,
    state: {
      ...state,
      player: nextPlayer,
      pendingPerkDraft: null,
    },
  };
}
