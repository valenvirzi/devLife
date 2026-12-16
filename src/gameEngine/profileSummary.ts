import type { CareerRunState } from "./initialRun";
import { createInitialPlayer } from "./initialRun";
import type { MinigameGrade } from "./interfaces/Persistence";
import type { PerkStatModifiers } from "./interfaces/Perk";
import type { Player } from "./interfaces/Player";
import { getAggregatedPerkEffects, getPerkById } from "./perks";
import { applyBackgroundToPlayer } from "./runSetup";

export interface SkillSnapshot {
  programmingSkills: number;
  softSkills: number;
  learningSkills: number;
  specializations: Record<string, number>;
  languages: Record<string, number>;
  frameworks: Record<string, number>;
}

export type SkillGroupId = "specializations" | "languages" | "frameworks";

export interface SkillBarEntry {
  id: string;
  level: number;
  delta: number;
}

export interface SkillGroupSummary {
  groupId: SkillGroupId;
  entries: SkillBarEntry[];
}

export interface CoreStatEntry {
  id: "programmingSkills" | "softSkills" | "learningSkills";
  value: number;
  delta: number;
}

export type PerkTotalKey =
  | "energyMax"
  | "focusMax"
  | "energyRecovery"
  | "focusRecovery"
  | "programmingSkills"
  | "softSkills"
  | "learningSkills"
  | "xpGainBonusPercent"
  | "critChance"
  | "salaryBoostPercent"
  | "workEnergyCostReduction"
  | "jobStressReduction"
  | "upkeepReductionPercent"
  | "courseDiscountPercent"
  | "interviewOddsBonusPercent"
  | "promotionOddsBonusPercent"
  | "sideHustleBonusCash"
  | "decompressFocusBonus"
  | "teamLeadTenureBonus"
  | "maxJobSearchTries"
  | "maxJobSearchResults"
  | "goodFitChance"
  | "bookmarkedJobsLimit"
  | "jobExpirationReductionFactor";

export interface PerkTotalEntry {
  key: PerkTotalKey;
  value: number;
}

export interface ProfileRunStatsSummary {
  tasksCompleted: number;
  coursesCompleted: number;
  promotionsEarned: number;
  minigameRounds: number;
  minigameBestStreak: number;
  minigameGrades: Record<MinigameGrade, number>;
}

export function captureSkillSnapshot(
  player: Pick<
    Player,
    "programmingSkills" | "softSkills" | "learningSkills" | "skills"
  >,
): SkillSnapshot {
  return {
    programmingSkills: player.programmingSkills,
    softSkills: player.softSkills,
    learningSkills: player.learningSkills,
    specializations: { ...player.skills.specializations },
    languages: { ...player.skills.languages },
    frameworks: { ...player.skills.frameworks },
  };
}

function isSkillRecord(value: unknown): value is Record<string, number> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(
    (entry) => typeof entry === "number" && Number.isFinite(entry),
  );
}

export function isValidSkillSnapshot(value: unknown): value is SkillSnapshot {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.programmingSkills === "number" &&
    Number.isFinite(record.programmingSkills) &&
    typeof record.softSkills === "number" &&
    Number.isFinite(record.softSkills) &&
    typeof record.learningSkills === "number" &&
    Number.isFinite(record.learningSkills) &&
    isSkillRecord(record.specializations) &&
    isSkillRecord(record.languages) &&
    isSkillRecord(record.frameworks)
  );
}

export function getStartingSkillsSnapshot(
  state: Pick<CareerRunState, "stats" | "backgroundId">,
): SkillSnapshot {
  if (isValidSkillSnapshot(state.stats?.startingSkills)) {
    return state.stats.startingSkills;
  }
  const fallbackPlayer = applyBackgroundToPlayer(
    createInitialPlayer(),
    state.backgroundId,
  );
  return captureSkillSnapshot(fallbackPlayer);
}

export function computeSkillDelta(current: number, starting: number): number {
  return Math.round(current) - Math.round(starting);
}

export function buildCoreStatsSummary(
  player: Pick<Player, "programmingSkills" | "softSkills" | "learningSkills">,
  startingSkills: SkillSnapshot,
): CoreStatEntry[] {
  return [
    {
      id: "programmingSkills",
      value: Math.round(player.programmingSkills),
      delta: computeSkillDelta(
        player.programmingSkills,
        startingSkills.programmingSkills,
      ),
    },
    {
      id: "softSkills",
      value: Math.round(player.softSkills),
      delta: computeSkillDelta(player.softSkills, startingSkills.softSkills),
    },
    {
      id: "learningSkills",
      value: Math.round(player.learningSkills),
      delta: computeSkillDelta(
        player.learningSkills,
        startingSkills.learningSkills,
      ),
    },
  ];
}

export function buildSkillGroups(
  player: Pick<Player, "skills">,
  startingSkills: SkillSnapshot,
): SkillGroupSummary[] {
  const groupOrder: SkillGroupId[] = [
    "specializations",
    "languages",
    "frameworks",
  ];

  return groupOrder.map((groupId) => {
    const currentGroup = player.skills[groupId];
    const startGroup = startingSkills[groupId];
    const entries: SkillBarEntry[] = Object.entries(currentGroup).map(
      ([id, level]) => ({
        id,
        level: Math.round(level),
        delta: computeSkillDelta(level, startGroup[id] ?? 0),
      }),
    );
    return { groupId, entries };
  });
}

export function getAggregatedPerkStatModifiers(
  player: Pick<Player, "acquiredPerks">,
): Required<PerkStatModifiers> {
  const totals: Required<PerkStatModifiers> = {
    energyMax: 0,
    focusMax: 0,
    energyRecovery: 0,
    focusRecovery: 0,
    programmingSkills: 0,
    softSkills: 0,
    learningSkills: 0,
    maxJobSearchTries: 0,
    maxJobSearchResults: 0,
    goodFitChance: 0,
    bookmarkedJobsLimit: 0,
    jobExpirationReductionFactor: 0,
  };

  for (const perkId of player.acquiredPerks ?? []) {
    const perk = getPerkById(perkId);
    const mods = perk?.statModifiers;
    if (!mods) continue;

    if (mods.energyMax) totals.energyMax += mods.energyMax;
    if (mods.focusMax) totals.focusMax += mods.focusMax;
    if (mods.energyRecovery) totals.energyRecovery += mods.energyRecovery;
    if (mods.focusRecovery) totals.focusRecovery += mods.focusRecovery;
    if (mods.programmingSkills)
      totals.programmingSkills += mods.programmingSkills;
    if (mods.softSkills) totals.softSkills += mods.softSkills;
    if (mods.learningSkills) totals.learningSkills += mods.learningSkills;
    if (mods.maxJobSearchTries)
      totals.maxJobSearchTries += mods.maxJobSearchTries;
    if (mods.maxJobSearchResults)
      totals.maxJobSearchResults += mods.maxJobSearchResults;
    if (mods.goodFitChance) totals.goodFitChance += mods.goodFitChance;
    if (mods.bookmarkedJobsLimit)
      totals.bookmarkedJobsLimit += mods.bookmarkedJobsLimit;
    if (mods.jobExpirationReductionFactor) {
      totals.jobExpirationReductionFactor += mods.jobExpirationReductionFactor;
    }
  }

  totals.goodFitChance = Math.round(totals.goodFitChance * 1000) / 1000;
  totals.jobExpirationReductionFactor =
    Math.round(totals.jobExpirationReductionFactor * 1000) / 1000;

  return totals;
}

export function buildPerkTotalsSummary(
  player: Pick<Player, "acquiredPerks">,
): PerkTotalEntry[] {
  const stats = getAggregatedPerkStatModifiers(player);
  const effects = getAggregatedPerkEffects(player);

  const candidates: PerkTotalEntry[] = [
    { key: "energyMax", value: stats.energyMax },
    { key: "focusMax", value: stats.focusMax },
    { key: "energyRecovery", value: stats.energyRecovery },
    { key: "focusRecovery", value: stats.focusRecovery },
    { key: "xpGainBonusPercent", value: Math.round(effects.xpGainBonusPercent * 100) },
    { key: "critChance", value: Math.round(effects.critChance * 100) },
    { key: "salaryBoostPercent", value: Math.round(effects.salaryBoostPercent * 100) },
    { key: "workEnergyCostReduction", value: effects.workEnergyCostReduction },
    { key: "jobStressReduction", value: effects.jobStressReduction },
    { key: "upkeepReductionPercent", value: Math.round(effects.upkeepReductionPercent * 100) },
    { key: "courseDiscountPercent", value: Math.round(effects.courseDiscountPercent * 100) },
    { key: "interviewOddsBonusPercent", value: effects.interviewOddsBonusPercent },
    { key: "promotionOddsBonusPercent", value: effects.promotionOddsBonusPercent },
    { key: "sideHustleBonusCash", value: effects.sideHustleBonusCash },
    { key: "decompressFocusBonus", value: effects.decompressFocusBonus },
    { key: "teamLeadTenureBonus", value: effects.teamLeadTenureBonus },
    { key: "programmingSkills", value: stats.programmingSkills },
    { key: "softSkills", value: stats.softSkills },
    { key: "learningSkills", value: stats.learningSkills },
    { key: "maxJobSearchTries", value: stats.maxJobSearchTries },
    { key: "maxJobSearchResults", value: stats.maxJobSearchResults },
    { key: "goodFitChance", value: Math.round(stats.goodFitChance * 100) },
    { key: "bookmarkedJobsLimit", value: stats.bookmarkedJobsLimit },
    {
      key: "jobExpirationReductionFactor",
      value: Math.round(stats.jobExpirationReductionFactor * 100),
    },
  ];

  return candidates.filter((entry) => entry.value !== 0);
}

export function buildRunStatsSummary(
  state: Pick<
    CareerRunState,
    "totalTasksCompleted" | "promotionsEarned" | "player" | "minigameStats"
  >,
): ProfileRunStatsSummary {
  return {
    tasksCompleted: state.totalTasksCompleted,
    coursesCompleted: state.player.completedCoursesIds.length,
    promotionsEarned: state.promotionsEarned,
    minigameRounds: state.minigameStats.rounds,
    minigameBestStreak: state.minigameStats.bestStreak,
    minigameGrades: { ...state.minigameStats.grades },
  };
}
