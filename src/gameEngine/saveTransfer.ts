import type { PersistedGameState } from "./initialRun";
import {
  PERSISTENCE_VERSION,
  extractPersistedState,
  migratePersistedState,
  parseStoredEnvelope,
} from "./persistence";

export type SaveImportErrorCode =
  | "empty"
  | "invalid_json"
  | "invalid_format"
  | "unsupported_version";

export interface SaveImportSummary {
  playerName: string;
  week: number;
  level: number;
  money: number;
  careerHistoryCount: number;
  unlockedThemesCount: number;
}

export type SaveImportResult =
  | { ok: true; state: PersistedGameState; summary: SaveImportSummary }
  | { ok: false; error: SaveImportErrorCode };

const RECOGNIZED_SAVE_KEYS = [
  "player",
  "currentWeek",
  "careerHistory",
  "unlockedThemes",
  "settings",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Serializes the persisted game state into the versioned envelope format used
 * by localStorage so exported saves round-trip cleanly through `persistence.ts`.
 */
export function exportSaveToJson(state: PersistedGameState): string {
  return JSON.stringify(
    {
      state: extractPersistedState(state),
      version: PERSISTENCE_VERSION,
    },
    null,
    2,
  );
}

/** Builds a dated filename for exported save JSON downloads. */
export function buildSaveFilename(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `devlife-save-${year}-${month}-${day}.json`;
}

/**
 * Parses, validates, migrates, and sanitizes an imported save JSON string.
 * Never throws; returns a typed error code for empty, corrupt, unrecognized,
 * or future-version files so the caller never mutates the active save.
 */
export function parseSaveImport(rawJson: string): SaveImportResult {
  if (typeof rawJson !== "string" || rawJson.trim().length === 0) {
    return { ok: false, error: "empty" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "invalid_json" };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: "invalid_format" };
  }

  const envelope = parseStoredEnvelope(rawJson);
  if (!envelope || !isRecord(envelope.state)) {
    return { ok: false, error: "invalid_format" };
  }

  if (envelope.version > PERSISTENCE_VERSION) {
    return { ok: false, error: "unsupported_version" };
  }

  const rawState = envelope.state;
  const hasRecognizedKey = RECOGNIZED_SAVE_KEYS.some((key) => key in rawState);
  if (!hasRecognizedKey) {
    return { ok: false, error: "invalid_format" };
  }

  if ("player" in rawState && !isRecord(rawState.player)) {
    return { ok: false, error: "invalid_format" };
  }

  const effectiveVersion =
    envelope.version >= 1 ? envelope.version : PERSISTENCE_VERSION;
  const migrated = migratePersistedState(rawState, effectiveVersion);

  return {
    ok: true,
    state: migrated,
    summary: {
      playerName: migrated.player.name,
      week: migrated.currentWeek,
      level: migrated.player.level,
      money: migrated.player.money,
      careerHistoryCount: migrated.careerHistory.length,
      unlockedThemesCount: migrated.unlockedThemes.length,
    },
  };
}
