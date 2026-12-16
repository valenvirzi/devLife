import { getSeniorityRank, isVictoryOutcome } from "./careerLifecycle";
import { DEFAULT_UNLOCKED_THEMES, type PersistedGameState } from "./initialRun";
import { ALL_THEME_IDS, type ThemeId } from "./interfaces/Theme";
import { getRunStat } from "./runStats";

export type AchievementTier = "bronze" | "silver" | "gold";

export type AchievementCategory =
  | "career"
  | "wealth"
  | "learning"
  | "work"
  | "survival"
  | "minigame"
  | "runs"
  | "hidden";

export const ACHIEVEMENT_CATEGORIES: readonly AchievementCategory[] = [
  "career",
  "wealth",
  "learning",
  "work",
  "survival",
  "minigame",
  "runs",
  "hidden",
];

export type AchievementReward =
  | { kind: "theme"; id: ThemeId }
  | { kind: "background"; id: string }
  | { kind: "modifier"; id: string }
  | { kind: "variant"; id: string };

export interface AchievementProgress {
  current: number;
  target: number;
}

export interface AchievementDefinition {
  id: string;
  category: AchievementCategory;
  tier: AchievementTier;
  /** Hidden achievements show as "???" until unlocked. */
  hidden?: boolean;
  reward?: AchievementReward;
  progress: (state: PersistedGameState) => AchievementProgress;
}

const VALID_THEME_ID_SET: ReadonlySet<string> = new Set(ALL_THEME_IDS);

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && VALID_THEME_ID_SET.has(value);
}

/** Starting-point thresholds (GDD 04); the simulator tunes them. */
export const ACHIEVEMENT_TARGETS = {
  rainyDayCash: 5000,
  synthwaveCash: 25000,
  collectorItems: 5,
  topHousingTier: 3,
  debtRecoveries: 2,
  studentCourses: 3,
  scholarCourses: 12,
  polyglotLanguages: 3,
  polyglotSkill: 75,
  ticketMachineTasks: 10,
  crunchLordTasks: 5,
  oneYearWeeks: 52,
  jobHopperCompanies: 4,
  exterminatorBugs: 200,
  zeroDowntimeDifficulty: 3,
  stormChaserTier: 5,
  fullStackTechs: 6,
  spotBugs: 7,
  commitCombo: 20,
  focusStreak: 10,
  againstOddsModifiers: 2,
  duckTasks: 20,
  decompressUses: 30,
  internWeeks: 26,
  goalsToWinAll: 3,
} as const;

const HOUSING_ID_PREFIX = "lifestyle-housing-";

const ratio = (current: number, target: number): AchievementProgress => ({
  current: Math.max(0, Math.min(current, target)),
  target,
});

const flag = (done: boolean): AchievementProgress => ({
  current: done ? 1 : 0,
  target: 1,
});

const counter = (state: PersistedGameState, key: string): number =>
  state.achievements.counters[key] ?? 0;

/** Sums `prefix<n>` counters whose numeric suffix is at least `min`. */
function counterAtLeast(
  state: PersistedGameState,
  prefix: string,
  min: number,
): number {
  let total = 0;
  for (const [key, value] of Object.entries(state.achievements.counters)) {
    if (!key.startsWith(prefix)) continue;
    const level = Number(key.slice(prefix.length));
    if (Number.isFinite(level) && level >= min) total += value;
  }
  return total;
}

const victoryScorecards = (state: PersistedGameState) =>
  [
    ...state.careerHistory,
    ...(state.activeScorecard ? [state.activeScorecard] : []),
  ].filter((entry) => isVictoryOutcome(entry.outcome));

const peakRank = (state: PersistedGameState): number =>
  Math.max(
    getSeniorityRank(state.peakSeniority),
    getSeniorityRank(state.currentJob?.seniorityLevel ?? "Unemployed"),
  );

const hasVictory = (state: PersistedGameState): boolean =>
  victoryScorecards(state).length > 0;

const housingTier = (state: PersistedGameState): number =>
  state.player.ownedPassiveItemsIds.reduce((best, id) => {
    if (!id.startsWith(HOUSING_ID_PREFIX)) return best;
    const tier = Number(id.slice(HOUSING_ID_PREFIX.length).split("-")[0]);
    return Number.isFinite(tier) ? Math.max(best, tier) : best;
  }, 0);

const languagesAtLeast = (state: PersistedGameState, level: number): number =>
  Object.values(state.player.skills.languages).filter((value) => value >= level)
    .length;

const wordRainTechCount = (state: PersistedGameState): number =>
  Object.entries(state.achievements.counters).filter(
    ([key, value]) => key.startsWith("wordRainTechRounds_") && value > 0,
  ).length;

const ended = (state: PersistedGameState) => state.activeScorecard;

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  // Career
  {
    id: "firstPaycheck",
    category: "career",
    tier: "bronze",
    progress: (s) =>
      flag(s.currentJob !== null || s.stats.companiesWorked.length > 0),
  },
  {
    id: "converted",
    category: "career",
    tier: "silver",
    reward: { kind: "background", id: "bootcamp-grad" },
    progress: (s) => flag(getRunStat(s.stats, "conversions") >= 1),
  },
  {
    id: "climber",
    category: "career",
    tier: "bronze",
    reward: { kind: "theme", id: "neo-brutalism" },
    progress: (s) => ratio(s.promotionsEarned, 1),
  },
  {
    id: "midLife",
    category: "career",
    tier: "silver",
    reward: { kind: "theme", id: "claymorphism" },
    progress: (s) => flag(peakRank(s) >= getSeniorityRank("Mid-Level")),
  },
  {
    id: "leadByExample",
    category: "career",
    tier: "gold",
    reward: { kind: "background", id: "career-switcher" },
    progress: (s) => flag(peakRank(s) >= getSeniorityRank("Lead")),
  },
  {
    id: "jobHopper",
    category: "career",
    tier: "silver",
    progress: (s) =>
      ratio(
        s.stats.companiesWorked.length,
        ACHIEVEMENT_TARGETS.jobHopperCompanies,
      ),
  },
  {
    id: "survivor",
    category: "career",
    tier: "silver",
    progress: (s) => flag(getRunStat(s.stats, "quickRecoveries") >= 1),
    reward: { kind: "modifier", id: "no-safety-net" },
  },
  // Wealth
  {
    id: "rainyDayFund",
    category: "wealth",
    tier: "bronze",
    progress: (s) => ratio(s.player.money, ACHIEVEMENT_TARGETS.rainyDayCash),
  },
  {
    id: "synthwaveMoney",
    category: "wealth",
    tier: "silver",
    reward: { kind: "theme", id: "synthwave-84" },
    progress: (s) => ratio(s.player.money, ACHIEVEMENT_TARGETS.synthwaveCash),
  },
  {
    id: "collector",
    category: "wealth",
    tier: "silver",
    reward: { kind: "theme", id: "neumorphism" },
    progress: (s) =>
      ratio(
        s.player.ownedPassiveItemsIds.length,
        ACHIEVEMENT_TARGETS.collectorItems,
      ),
  },
  {
    id: "penthouse",
    category: "wealth",
    tier: "gold",
    progress: (s) => ratio(housingTier(s), ACHIEVEMENT_TARGETS.topHousingTier),
  },
  {
    id: "backFromTheBrink",
    category: "wealth",
    tier: "silver",
    reward: { kind: "modifier", id: "recession" },
    progress: (s) =>
      ratio(
        getRunStat(s.stats, "debtRecoveries"),
        1,
      ),
  },
  // Learning
  {
    id: "student",
    category: "learning",
    tier: "bronze",
    reward: { kind: "theme", id: "monokai" },
    progress: (s) =>
      ratio(
        s.player.completedCoursesIds.length,
        ACHIEVEMENT_TARGETS.studentCourses,
      ),
  },
  {
    id: "scholar",
    category: "learning",
    tier: "gold",
    reward: { kind: "background", id: "cs-graduate" },
    progress: (s) =>
      ratio(
        s.player.completedCoursesIds.length,
        ACHIEVEMENT_TARGETS.scholarCourses,
      ),
  },
  {
    id: "polyglot",
    category: "learning",
    tier: "silver",
    progress: (s) =>
      ratio(
        languagesAtLeast(s, ACHIEVEMENT_TARGETS.polyglotSkill),
        ACHIEVEMENT_TARGETS.polyglotLanguages,
      ),
  },
  // Work
  {
    id: "ticketMachine",
    category: "work",
    tier: "bronze",
    reward: { kind: "theme", id: "crt-terminal" },
    progress: (s) =>
      ratio(s.totalTasksCompleted, ACHIEVEMENT_TARGETS.ticketMachineTasks),
  },
  {
    id: "crunchLord",
    category: "work",
    tier: "silver",
    progress: (s) =>
      ratio(
        getRunStat(s.stats, "finalWeekTasks"),
        ACHIEVEMENT_TARGETS.crunchLordTasks,
      ),
  },
  // Survival
  {
    id: "oneYearIn",
    category: "survival",
    tier: "bronze",
    reward: { kind: "theme", id: "dracula" },
    progress: (s) => ratio(s.currentWeek, ACHIEVEMENT_TARGETS.oneYearWeeks),
  },
  {
    id: "closeCall",
    category: "survival",
    tier: "bronze",
    progress: (s) => flag(getRunStat(s.stats, "closeCalls") >= 1),
  },
  {
    id: "zen",
    category: "survival",
    tier: "gold",
    reward: { kind: "modifier", id: "crunch-culture" },
    progress: (s) => {
      const card = ended(s);
      return flag(
        card !== null &&
          card.outcome !== "burnout" &&
          getRunStat(s.stats, "burnoutWarnings") === 0,
      );
    },
  },
  // Minigames
  {
    id: "exterminator",
    category: "minigame",
    tier: "silver",
    reward: { kind: "variant", id: "bugSquash:nightShift" },
    progress: (s) =>
      ratio(
        counter(s, "bugsSquashed"),
        ACHIEVEMENT_TARGETS.exterminatorBugs,
      ),
  },
  {
    id: "zeroDowntime",
    category: "minigame",
    tier: "gold",
    reward: { kind: "variant", id: "bugSquash:prodOutage" },
    progress: (s) =>
      flag(
        counterAtLeast(
          s,
          "gradeS:bugSquash:d",
          ACHIEVEMENT_TARGETS.zeroDowntimeDifficulty,
        ) > 0,
      ),
  },
  {
    id: "stormChaser",
    category: "minigame",
    tier: "gold",
    reward: { kind: "variant", id: "wordRain:downpour" },
    progress: (s) =>
      flag(
        counterAtLeast(
          s,
          "gradeS:wordRain:d",
          ACHIEVEMENT_TARGETS.stormChaserTier,
        ) > 0,
      ),
  },
  {
    id: "fullStackFingers",
    category: "minigame",
    tier: "gold",
    reward: { kind: "variant", id: "wordRain:polyglotPack" },
    progress: (s) => ratio(wordRainTechCount(s), ACHIEVEMENT_TARGETS.fullStackTechs),
  },
  {
    id: "needleInAHaystack",
    category: "minigame",
    tier: "silver",
    progress: (s) => flag(counter(s, "spotBugsBigRound") > 0),
  },
  {
    id: "photographicMemory",
    category: "minigame",
    tier: "silver",
    progress: (s) => flag(counter(s, "commitCombo20") > 0),
  },
  {
    id: "lexicon",
    category: "minigame",
    tier: "silver",
    progress: (s) => flag(counter(s, "keywordIn2") > 0),
  },
  {
    id: "shipIt",
    category: "minigame",
    tier: "silver",
    progress: (s) => flag(counter(s, "gradeS:deployMash") > 0),
  },
  {
    id: "onFire",
    category: "minigame",
    tier: "silver",
    progress: (s) =>
      ratio(
        Math.max(s.focusStreak, s.minigameStats.bestStreak),
        ACHIEVEMENT_TARGETS.focusStreak,
      ),
  },
  // Runs
  {
    id: "victory",
    category: "runs",
    tier: "silver",
    reward: { kind: "theme", id: "liquid-glass" },
    progress: (s) => flag(hasVictory(s)),
  },
  {
    id: "hatTrick",
    category: "runs",
    tier: "gold",
    reward: { kind: "background", id: "prodigy" },
    progress: (s) =>
      ratio(
        new Set(victoryScorecards(s).map((entry) => entry.careerGoalId)).size,
        ACHIEVEMENT_TARGETS.goalsToWinAll,
      ),
  },
  {
    id: "sTier",
    category: "runs",
    tier: "gold",
    progress: (s) =>
      flag(
        [...s.careerHistory, ...(s.activeScorecard ? [s.activeScorecard] : [])].some(
          (entry) => entry.grade === "S",
        ),
      ),
  },
  {
    id: "againstTheOdds",
    category: "runs",
    tier: "gold",
    progress: (s) =>
      flag(
        s.activeScorecard !== null &&
          isVictoryOutcome(s.activeScorecard.outcome) &&
          s.activeModifiers.length >= ACHIEVEMENT_TARGETS.againstOddsModifiers,
      ),
  },
  // Hidden
  {
    id: "rubberDuckDebugging",
    category: "hidden",
    tier: "silver",
    hidden: true,
    progress: (s) =>
      ratio(
        getRunStat(s.stats, "duckTasks"),
        ACHIEVEMENT_TARGETS.duckTasks,
      ),
  },
  {
    id: "touchGrass",
    category: "hidden",
    tier: "silver",
    hidden: true,
    progress: (s) =>
      ratio(s.stats.decompressCount, ACHIEVEMENT_TARGETS.decompressUses),
  },
  {
    id: "internForever",
    category: "hidden",
    tier: "silver",
    hidden: true,
    progress: (s) =>
      ratio(
        getRunStat(s.stats, "internWeeks"),
        ACHIEVEMENT_TARGETS.internWeeks,
      ),
  },
];

const BY_ID: ReadonlyMap<string, AchievementDefinition> = new Map(
  ACHIEVEMENTS.map((def) => [def.id, def]),
);

export function getAchievementDefinition(
  id: string,
): AchievementDefinition | undefined {
  return BY_ID.get(id);
}

/** The achievement whose reward is this theme (for the Settings gallery hint). */
export function getAchievementForTheme(
  themeId: ThemeId,
): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find(
    (def) => def.reward?.kind === "theme" && def.reward.id === themeId,
  );
}

export function isAchievementComplete(
  def: AchievementDefinition,
  state: PersistedGameState,
): boolean {
  const { current, target } = def.progress(state);
  return current >= target;
}

export interface AchievementEvaluationResult<T extends PersistedGameState> {
  state: T;
  /** Ids unlocked by this evaluation (drives the reveal); migrated ones are excluded. */
  newlyUnlocked: string[];
}

function addUnique(list: readonly string[], id: string): string[] {
  return list.includes(id) ? [...list] : [...list, id];
}

function applyReward<T extends PersistedGameState>(
  state: T,
  reward: AchievementReward,
): T {
  switch (reward.kind) {
    case "theme":
      return { ...state, unlockedThemes: addUnique(state.unlockedThemes, reward.id) as ThemeId[] };
    case "background":
      return {
        ...state,
        unlockedBackgrounds: addUnique(state.unlockedBackgrounds, reward.id),
      };
    case "modifier":
      return {
        ...state,
        unlockedModifiers: addUnique(state.unlockedModifiers, reward.id),
      };
    case "variant":
      return {
        ...state,
        unlockedMinigameVariants: addUnique(
          state.unlockedMinigameVariants,
          reward.id,
        ),
      };
  }
}

/**
 * Evaluates every definition against run and meta state. Pure: returns the
 * state with new unlocks and rewards written to the v2 meta lists.
 *
 * Migration: a theme the player already owns marks its achievement unlocked
 * silently, so existing players keep their themes and see no reveal.
 */
export function evaluateAchievements<T extends PersistedGameState>(
  state: T,
  now: string = new Date().toISOString(),
): AchievementEvaluationResult<T> {
  const ownedThemes = new Set<string>([
    ...DEFAULT_UNLOCKED_THEMES,
    ...state.unlockedThemes.filter(isValidThemeId),
  ]);
  const unlocked = { ...state.achievements.unlocked };
  const newlyUnlocked: string[] = [];
  let next: T = state;
  let changed = false;

  for (const def of ACHIEVEMENTS) {
    if (unlocked[def.id]) continue;

    const alreadyOwnsTheme =
      def.reward?.kind === "theme" && ownedThemes.has(def.reward.id);
    if (alreadyOwnsTheme) {
      unlocked[def.id] = now;
      changed = true;
      continue;
    }

    if (!isAchievementComplete(def, next)) continue;
    unlocked[def.id] = now;
    newlyUnlocked.push(def.id);
    changed = true;
    if (def.reward) next = applyReward(next, def.reward);
  }

  if (!changed) return { state, newlyUnlocked };
  return {
    state: { ...next, achievements: { ...next.achievements, unlocked } },
    newlyUnlocked,
  };
}
