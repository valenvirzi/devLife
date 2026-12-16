import type { RunStats } from "./interfaces/Persistence";

/** Reads a numeric run stat (extra keys on `RunStats` are numbers or absent). */
export function getRunStat(stats: RunStats, key: string): number {
  const value = stats[key];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** Returns new stats with `key` increased by `amount` (default 1). */
export function bumpRunStat(stats: RunStats, key: string, amount = 1): RunStats {
  return { ...stats, [key]: getRunStat(stats, key) + amount };
}

/** Returns new stats with `company` recorded once in `companiesWorked`. */
export function recordCompanyWorked(stats: RunStats, company: string): RunStats {
  if (stats.companiesWorked.includes(company)) return stats;
  return { ...stats, companiesWorked: [...stats.companiesWorked, company] };
}

/** Numeric run-stat keys written by the engine and read by achievements. */
export const TRACKED_RUN_STAT_KEYS = [
  "finalWeekTasks",
  "duckTasks",
  "conversions",
  "internWeeks",
  "firedWeek",
  "hasBeenFired",
  "quickRecoveries",
  "debtRecoveries",
  "burnoutWarnings",
  "closeCalls",
] as const;
