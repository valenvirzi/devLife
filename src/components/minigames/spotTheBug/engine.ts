import type { MinigameParams } from "../../../gameEngine/minigames/pool";
import { getPairsForRound, type LookalikePairId } from "./pairs";
import {
  getSpotTheBugParams,
  SPOT_THE_BUG_WRONG_TAP_PENALTY_MS,
} from "./score";

/**
 * Pure simulation and round generator for Spot the Bug.
 * Deterministic when given a seeded rng. No React or DOM imports.
 */

export const BOARD_EDGE_PADDING = 0.09;
export const MAX_CROWD_SIZE = 36;
export const SCATTER_START_ROUND = 4;

export interface SpotTheBugConfig {
  durationMs: number;
  targetBugs: number;
  baseCrowdSize: number;
  baseDriftSpeed: number;
  wrongTapPenaltyMs: number;
}

export interface SpotTheBugItem {
  id: number;
  isBug: boolean;
  /** Normalized board position in [BOARD_EDGE_PADDING, 1 - BOARD_EDGE_PADDING]. */
  x: number;
  y: number;
  /** Velocity in board widths/heights per second. */
  vx: number;
  vy: number;
}

export interface SpotTheBugRound {
  round: number;
  pairId: LookalikePairId;
  scattered: boolean;
  driftSpeed: number;
  items: readonly SpotTheBugItem[];
}

export interface SpotTheBugState {
  config: SpotTheBugConfig;
  elapsedMs: number;
  bugsFound: number;
  wrongTaps: number;
  lastWrongTapMs: number | null;
  lastFoundMs: number | null;
  currentRound: SpotTheBugRound;
}

export type SpotTheBugEvent = "spotBug" | "wrongTap";

export interface SpotTheBugStepResult {
  state: SpotTheBugState;
  events: SpotTheBugEvent[];
}

function readNumber(
  params: MinigameParams,
  key: string,
  fallback: number,
): number {
  const value = params[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function resolveSpotTheBugConfig(
  params: MinigameParams,
  durationMs: number,
): SpotTheBugConfig {
  const defaults = getSpotTheBugParams(1);
  return {
    durationMs: Math.max(1000, durationMs),
    targetBugs: Math.max(
      1,
      Math.round(readNumber(params, "targetBugs", defaults.targetBugs)),
    ),
    baseCrowdSize: Math.max(
      4,
      Math.round(readNumber(params, "baseCrowdSize", defaults.baseCrowdSize)),
    ),
    baseDriftSpeed: Math.max(
      0.02,
      readNumber(params, "baseDriftSpeed", defaults.baseDriftSpeed),
    ),
    wrongTapPenaltyMs: Math.max(
      0,
      readNumber(
        params,
        "wrongTapPenaltyMs",
        SPOT_THE_BUG_WRONG_TAP_PENALTY_MS,
      ),
    ),
  };
}

export interface GenerateRoundInput {
  round: number;
  baseCrowdSize: number;
  baseDriftSpeed: number;
  rng: () => number;
  lastPairId?: LookalikePairId | null;
}

export function generateSpotTheBugRound(
  input: GenerateRoundInput,
): SpotTheBugRound {
  const round = Math.max(1, Math.floor(input.round));
  const crowdSize = Math.min(
    MAX_CROWD_SIZE,
    Math.max(4, input.baseCrowdSize + (round - 1) * 3),
  );
  const driftSpeed = input.baseDriftSpeed * (1 + (round - 1) * 0.16);
  const scattered = round >= SCATTER_START_ROUND;

  const eligiblePairs = getPairsForRound(round);
  const freshPairs = input.lastPairId
    ? eligiblePairs.filter((pair) => pair.id !== input.lastPairId)
    : eligiblePairs;
  const pairPool = freshPairs.length > 0 ? freshPairs : eligiblePairs;
  const pairIndex = Math.min(
    pairPool.length - 1,
    Math.floor(input.rng() * pairPool.length),
  );
  const pairId = pairPool[pairIndex].id;

  // Exactly one bug in the crowd.
  const bugIndex = Math.min(crowdSize - 1, Math.floor(input.rng() * crowdSize));

  const minPos = BOARD_EDGE_PADDING;
  const maxPos = 1 - BOARD_EDGE_PADDING;
  const span = maxPos - minPos;

  const items: SpotTheBugItem[] = [];

  if (scattered) {
    // From round 4 onward: free scatter across the board, allowing overlap.
    for (let i = 0; i < crowdSize; i++) {
      const x = minPos + input.rng() * span;
      const y = minPos + input.rng() * span;
      const angle = input.rng() * Math.PI * 2;
      const speedScale = 0.75 + input.rng() * 0.55;
      items.push({
        id: round * 100 + i,
        isBug: i === bugIndex,
        x,
        y,
        vx: Math.cos(angle) * driftSpeed * speedScale,
        vy: Math.sin(angle) * driftSpeed * speedScale,
      });
    }
  } else {
    // Rounds 1-3: jittered grid so icons are evenly distributed and readable.
    const cols = Math.ceil(Math.sqrt(crowdSize));
    const rows = Math.ceil(crowdSize / cols);
    const cellW = span / cols;
    const cellH = span / rows;

    // Shuffle cell indices deterministically so the bug isn't biased to a corner.
    const cellIndices = Array.from({ length: cols * rows }, (_, idx) => idx);
    for (let i = cellIndices.length - 1; i > 0; i--) {
      const j = Math.floor(input.rng() * (i + 1));
      const tmp = cellIndices[i];
      cellIndices[i] = cellIndices[j];
      cellIndices[j] = tmp;
    }

    for (let i = 0; i < crowdSize; i++) {
      const cell = cellIndices[i];
      const col = cell % cols;
      const row = Math.floor(cell / cols);
      const jitterX = (input.rng() - 0.5) * cellW * 0.45;
      const jitterY = (input.rng() - 0.5) * cellH * 0.45;
      const x = Math.max(
        minPos,
        Math.min(maxPos, minPos + (col + 0.5) * cellW + jitterX),
      );
      const y = Math.max(
        minPos,
        Math.min(maxPos, minPos + (row + 0.5) * cellH + jitterY),
      );
      const angle = input.rng() * Math.PI * 2;
      const speedScale = 0.8 + input.rng() * 0.4;
      items.push({
        id: round * 100 + i,
        isBug: i === bugIndex,
        x,
        y,
        vx: Math.cos(angle) * driftSpeed * speedScale,
        vy: Math.sin(angle) * driftSpeed * speedScale,
      });
    }
  }

  return {
    round,
    pairId,
    scattered,
    driftSpeed,
    items,
  };
}

export function createSpotTheBugState(
  config: SpotTheBugConfig,
  rng: () => number,
): SpotTheBugState {
  return {
    config,
    elapsedMs: 0,
    bugsFound: 0,
    wrongTaps: 0,
    lastWrongTapMs: null,
    lastFoundMs: null,
    currentRound: generateSpotTheBugRound({
      round: 1,
      baseCrowdSize: config.baseCrowdSize,
      baseDriftSpeed: config.baseDriftSpeed,
      rng,
      lastPairId: null,
    }),
  };
}

export function isSpotTheBugOver(state: SpotTheBugState): boolean {
  return state.elapsedMs >= state.config.durationMs;
}

export function stepSpotTheBug(
  state: SpotTheBugState,
  dtMs: number,
): SpotTheBugState {
  if (isSpotTheBugOver(state) || dtMs <= 0) return state;

  const elapsedMs = Math.min(state.config.durationMs, state.elapsedMs + dtMs);
  const dtSec = dtMs / 1000;
  const minPos = BOARD_EDGE_PADDING;
  const maxPos = 1 - BOARD_EDGE_PADDING;

  const items = state.currentRound.items.map((item) => {
    let x = item.x + item.vx * dtSec;
    let y = item.y + item.vy * dtSec;
    let vx = item.vx;
    let vy = item.vy;

    if (x < minPos) {
      x = minPos + (minPos - x);
      vx = Math.abs(vx);
    } else if (x > maxPos) {
      x = maxPos - (x - maxPos);
      vx = -Math.abs(vx);
    }

    if (y < minPos) {
      y = minPos + (minPos - y);
      vy = Math.abs(vy);
    } else if (y > maxPos) {
      y = maxPos - (y - maxPos);
      vy = -Math.abs(vy);
    }

    return {
      ...item,
      x: Math.max(minPos, Math.min(maxPos, x)),
      y: Math.max(minPos, Math.min(maxPos, y)),
      vx,
      vy,
    };
  });

  return {
    ...state,
    elapsedMs,
    currentRound: {
      ...state.currentRound,
      items,
    },
  };
}

export function tapSpotTheBugItem(
  state: SpotTheBugState,
  itemId: number,
  rng: () => number,
): SpotTheBugStepResult {
  if (isSpotTheBugOver(state)) {
    return { state, events: [] };
  }

  const target = state.currentRound.items.find((item) => item.id === itemId);
  if (!target) {
    return { state, events: [] };
  }

  if (target.isBug) {
    const nextRoundNumber = state.currentRound.round + 1;
    const nextRound = generateSpotTheBugRound({
      round: nextRoundNumber,
      baseCrowdSize: state.config.baseCrowdSize,
      baseDriftSpeed: state.config.baseDriftSpeed,
      rng,
      lastPairId: state.currentRound.pairId,
    });
    return {
      state: {
        ...state,
        bugsFound: state.bugsFound + 1,
        lastFoundMs: state.elapsedMs,
        currentRound: nextRound,
      },
      events: ["spotBug"],
    };
  }

  // Wrong tap costs 1 s (or configured penalty) off the session timer.
  const penalizedElapsed = Math.min(
    state.config.durationMs,
    state.elapsedMs + state.config.wrongTapPenaltyMs,
  );
  return {
    state: {
      ...state,
      elapsedMs: penalizedElapsed,
      wrongTaps: state.wrongTaps + 1,
      lastWrongTapMs: penalizedElapsed,
    },
    events: ["wrongTap"],
  };
}
