import type { MinigameParams } from "../../../gameEngine/minigames/pool";
import { getBugSquashParams } from "./score";

export type BugSquashEntityKind = "bug" | "feature";
export type BugSquashEntityStatus = "crawling" | "squashed" | "escaped" | "tapped";
export type BugSquashEvent = "squash" | "decoyTap" | "escape";

export interface BugSquashEntity {
  id: number;
  kind: BugSquashEntityKind;
  /** 0-based code line index. */
  line: number;
  /** Normalized horizontal position [0, 1] along the code line. */
  x: number;
  /** Normalized horizontal speed (board-widths per second). */
  speed: number;
  status: BugSquashEntityStatus;
  /** Elapsed ms when the entity was resolved (for splat/pop display). */
  resolvedAtMs?: number;
  /** Visual variant index (0..2) for variety. */
  variant: number;
}

export interface BugSquashConfig {
  lines: number;
  spawnIntervalMs: number;
  crawlSpeed: number;
  featureRatio: number;
  maxConcurrent: number;
  durationMs: number;
}

export interface BugSquashState {
  config: BugSquashConfig;
  elapsedMs: number;
  nextSpawnMs: number;
  nextEntityId: number;
  entities: BugSquashEntity[];
  /** Per-line timestamp (in elapsedMs) until which the line shows red escape feedback. */
  lineAlertUntilMs: number[];
  squashed: number;
  wrongTaps: number;
  spawnedBugs: number;
  escapedBugs: number;
  /** Timestamp of the most recent wrong tap (for board nudge). */
  lastWrongTapMs: number | null;
}

export interface BugSquashStepResult {
  state: BugSquashState;
  events: BugSquashEvent[];
}

const INITIAL_SPAWN_DELAY_MS = 350;
const NO_SPAWN_TAIL_MS = 900;
const RESOLVED_LINGER_MS = 420;
const LINE_ALERT_DURATION_MS = 900;

export function resolveBugSquashConfig(
  params: MinigameParams,
  durationMs: number,
): BugSquashConfig {
  const defaults = getBugSquashParams(1);
  const speedMultiplier =
    typeof params.speedMultiplier === "number" && params.speedMultiplier > 0
      ? params.speedMultiplier
      : 1;
  const spawnIntervalMultiplier =
    typeof params.spawnIntervalMultiplier === "number" &&
    params.spawnIntervalMultiplier > 0
      ? params.spawnIntervalMultiplier
      : 1;

  const lines =
    typeof params.lines === "number" && params.lines >= 4
      ? Math.round(params.lines)
      : defaults.lines;
  const baseSpawnInterval =
    typeof params.spawnIntervalMs === "number" && params.spawnIntervalMs > 0
      ? params.spawnIntervalMs
      : defaults.spawnIntervalMs;
  const baseCrawlSpeed =
    typeof params.crawlSpeed === "number" && params.crawlSpeed > 0
      ? params.crawlSpeed
      : defaults.crawlSpeed;
  const featureRatio =
    typeof params.featureRatio === "number"
      ? Math.min(0.6, Math.max(0, params.featureRatio))
      : defaults.featureRatio;
  const maxConcurrent =
    typeof params.maxConcurrent === "number" && params.maxConcurrent >= 1
      ? Math.round(params.maxConcurrent)
      : defaults.maxConcurrent;

  return {
    lines,
    spawnIntervalMs: Math.max(250, Math.round(baseSpawnInterval * spawnIntervalMultiplier)),
    crawlSpeed: baseCrawlSpeed * speedMultiplier,
    featureRatio,
    maxConcurrent,
    durationMs: Math.max(1000, durationMs),
  };
}

export function createBugSquashState(
  config: BugSquashConfig,
): BugSquashState {
  return {
    config,
    elapsedMs: 0,
    nextSpawnMs: INITIAL_SPAWN_DELAY_MS,
    nextEntityId: 1,
    entities: [],
    lineAlertUntilMs: Array.from({ length: config.lines }, () => 0),
    squashed: 0,
    wrongTaps: 0,
    spawnedBugs: 0,
    escapedBugs: 0,
    lastWrongTapMs: null,
  };
}

function pickSpawnLine(
  lines: number,
  entities: readonly BugSquashEntity[],
  rng: () => number,
): number {
  const crowded = new Set<number>();
  for (const entity of entities) {
    if (entity.status === "crawling" && entity.x < 0.28) {
      crowded.add(entity.line);
    }
  }
  const open: number[] = [];
  for (let i = 0; i < lines; i++) {
    if (!crowded.has(i)) open.push(i);
  }
  const pool = open.length > 0 ? open : Array.from({ length: lines }, (_, i) => i);
  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[index];
}

export function stepBugSquash(
  state: BugSquashState,
  dtMs: number,
  rng: () => number,
): BugSquashStepResult {
  const clampedDt = Math.max(0, Math.min(100, dtMs));
  const elapsedMs = state.elapsedMs + clampedDt;
  const dtSeconds = clampedDt / 1000;
  const events: BugSquashEvent[] = [];

  let escapedBugs = state.escapedBugs;
  const lineAlertUntilMs = [...state.lineAlertUntilMs];

  const nextEntities: BugSquashEntity[] = [];
  let crawlingCount = 0;

  for (const entity of state.entities) {
    if (entity.status !== "crawling") {
      if (
        entity.resolvedAtMs !== undefined &&
        elapsedMs - entity.resolvedAtMs < RESOLVED_LINGER_MS
      ) {
        nextEntities.push(entity);
      }
      continue;
    }

    const nextX = entity.x + entity.speed * dtSeconds;
    if (nextX >= 1) {
      if (entity.kind === "bug") {
        escapedBugs += 1;
        lineAlertUntilMs[entity.line] = elapsedMs + LINE_ALERT_DURATION_MS;
        events.push("escape");
      }
      continue;
    }

    crawlingCount += 1;
    nextEntities.push({ ...entity, x: nextX });
  }

  let nextSpawnMs = state.nextSpawnMs;
  let nextEntityId = state.nextEntityId;
  let spawnedBugs = state.spawnedBugs;

  const canSpawn =
    elapsedMs >= nextSpawnMs &&
    elapsedMs < state.config.durationMs - NO_SPAWN_TAIL_MS &&
    crawlingCount < state.config.maxConcurrent;

  if (canSpawn) {
    const line = pickSpawnLine(state.config.lines, nextEntities, rng);
    // Guarantee the very first spawn is always a bug so the player immediately sees a target.
    const isFeature =
      spawnedBugs > 0 && rng() < state.config.featureRatio;
    const kind: BugSquashEntityKind = isFeature ? "feature" : "bug";
    const speedJitter = 0.88 + rng() * 0.28;
    const variant = Math.floor(rng() * 3);

    nextEntities.push({
      id: nextEntityId,
      kind,
      line,
      x: 0.02,
      speed: state.config.crawlSpeed * speedJitter,
      status: "crawling",
      variant,
    });

    nextEntityId += 1;
    if (kind === "bug") {
      spawnedBugs += 1;
    }
    const intervalJitter = 0.85 + rng() * 0.3;
    nextSpawnMs = elapsedMs + Math.round(state.config.spawnIntervalMs * intervalJitter);
  }

  return {
    state: {
      ...state,
      elapsedMs,
      nextSpawnMs,
      nextEntityId,
      entities: nextEntities,
      lineAlertUntilMs,
      spawnedBugs,
      escapedBugs,
    },
    events,
  };
}

export function tapBugSquashEntity(
  state: BugSquashState,
  entityId: number,
): BugSquashStepResult {
  const target = state.entities.find(
    (entity) => entity.id === entityId && entity.status === "crawling",
  );
  if (!target) {
    return { state, events: [] };
  }

  const isBug = target.kind === "bug";
  const nextEntities = state.entities.map((entity) =>
    entity.id === entityId
      ? {
          ...entity,
          status: (isBug ? "squashed" : "tapped") as BugSquashEntityStatus,
          resolvedAtMs: state.elapsedMs,
        }
      : entity,
  );

  return {
    state: {
      ...state,
      entities: nextEntities,
      squashed: state.squashed + (isBug ? 1 : 0),
      wrongTaps: state.wrongTaps + (isBug ? 0 : 1),
      lastWrongTapMs: isBug ? state.lastWrongTapMs : state.elapsedMs,
    },
    events: [isBug ? "squash" : "decoyTap"],
  };
}

export function isBugSquashOver(state: BugSquashState): boolean {
  return state.elapsedMs >= state.config.durationMs;
}
