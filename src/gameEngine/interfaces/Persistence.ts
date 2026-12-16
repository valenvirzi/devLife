export type WordRainInputMode = "auto" | "type" | "tap";

export interface GameSettings {
  sfxVolume: number;
  musicVolume: number;
  masterMuted: boolean;
  haptics: boolean;
  reduceMotion: boolean;
  minigamesEnabled: boolean;
  minigameExtendedTime: boolean;
  minigameTapAssist: boolean;
  wordRainInputMode: WordRainInputMode;
}

export type SettingsState = GameSettings;

export interface OnboardingState {
  completedSteps: string[];
  dismissedHints: string[];
  skipped: boolean;
}

export interface AchievementsState {
  unlocked: Record<string, string>;
  counters: Record<string, number>;
}

export type MinigameGrade = "S" | "A" | "B" | "C" | "F";

export interface MinigameStats {
  rounds: number;
  grades: Record<MinigameGrade, number>;
  bestStreak: number;
}

export interface RunLogEntry {
  week: number;
  type: string;
  [key: string]: unknown;
}

export interface ScheduledEvent {
  eventId: string;
  dueWeek: number;
}

export interface TimedUpkeep {
  id: string;
  amount: number;
  weeksLeft: number;
}

export interface RunStats {
  decompressCount: number;
  consumablesUsed: number;
  companiesWorked: string[];
  [key: string]: unknown;
}
