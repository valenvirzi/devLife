import { getSeniorityRank, isVictoryOutcome } from "./careerLifecycle";
import {
  DEFAULT_UNLOCKED_THEMES,
  type PersistedGameState,
} from "./initialRun";
import { ALL_THEME_IDS, type ThemeId } from "./interfaces/Theme";

const VALID_THEME_ID_SET: ReadonlySet<string> = new Set(ALL_THEME_IDS);

export const THEME_MILESTONE_THRESHOLDS = {
  monokaiCourses: 3,
  draculaWeeks: 52,
  crtTerminalTasks: 10,
  synthwaveMoney: 25000,
  neoBrutalismPromotions: 1,
  neumorphismPassiveItems: 5,
  claymorphismSeniority: "Mid-Level",
} as const;

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && VALID_THEME_ID_SET.has(value);
}

export interface ThemeUnlockEvaluationResult<T extends PersistedGameState> {
  state: T;
  newlyUnlocked: ThemeId[];
}

export function evaluateThemeUnlocks<T extends PersistedGameState>(
  state: T,
): ThemeUnlockEvaluationResult<T> {
  const alreadyUnlocked = new Set<ThemeId>([
    ...DEFAULT_UNLOCKED_THEMES,
    ...state.unlockedThemes.filter(isValidThemeId),
  ]);

  const newlyUnlocked: ThemeId[] = [];

  const grant = (themeId: ThemeId, condition: boolean) => {
    if (!alreadyUnlocked.has(themeId) && condition) {
      alreadyUnlocked.add(themeId);
      newlyUnlocked.push(themeId);
    }
  };

  grant(
    "monokai",
    state.player.completedCoursesIds.length >=
      THEME_MILESTONE_THRESHOLDS.monokaiCourses,
  );

  grant(
    "dracula",
    state.currentWeek >= THEME_MILESTONE_THRESHOLDS.draculaWeeks,
  );

  grant(
    "crt-terminal",
    state.totalTasksCompleted >= THEME_MILESTONE_THRESHOLDS.crtTerminalTasks,
  );

  grant(
    "synthwave-84",
    state.player.money >= THEME_MILESTONE_THRESHOLDS.synthwaveMoney,
  );

  grant(
    "neo-brutalism",
    state.promotionsEarned >= THEME_MILESTONE_THRESHOLDS.neoBrutalismPromotions,
  );

  grant(
    "neumorphism",
    state.player.ownedPassiveItemsIds.length >=
      THEME_MILESTONE_THRESHOLDS.neumorphismPassiveItems,
  );

  const midLevelRank = getSeniorityRank(
    THEME_MILESTONE_THRESHOLDS.claymorphismSeniority,
  );
  const peakRank = getSeniorityRank(state.peakSeniority);
  const currentJobRank = getSeniorityRank(
    state.currentJob?.seniorityLevel ?? "Unemployed",
  );
  grant(
    "claymorphism",
    peakRank >= midLevelRank || currentJobRank >= midLevelRank,
  );

  const hasVictory =
    (state.activeScorecard !== null &&
      isVictoryOutcome(state.activeScorecard.outcome)) ||
    state.careerHistory.some((entry) => isVictoryOutcome(entry.outcome));
  grant("liquid-glass", hasVictory);

  if (newlyUnlocked.length === 0) {
    return { state, newlyUnlocked };
  }

  return {
    state: {
      ...state,
      unlockedThemes: Array.from(alreadyUnlocked),
    },
    newlyUnlocked,
  };
}
