import { clampPerformance } from "../../../gameEngine/minigames/focusedSession";
import { createSeededRng } from "../../../gameEngine/minigames/pool";

/**
 * Pure scoring & simulation engine for Deploy Mash (GDD 03 #deploy-mash).
 * No React or DOM imports here: every rule is deterministic and unit-tested.
 */

export const DEPLOY_MASH_SHORT_DURATION_MS = 8_000;
export const DEPLOY_MASH_LONG_DURATION_MS = 10_000;
/** Anti-autoclicker cap: inputs faster than 25 taps/s are ignored. */
export const DEPLOY_MASH_MAX_TAPS_PER_SECOND = 25;
export const DEPLOY_MASH_MIN_TAP_INTERVAL_MS =
  1_000 / DEPLOY_MASH_MAX_TAPS_PER_SECOND;
export const DEPLOY_MASH_TAP_GAIN = 1;
/**
 * Fixed auto-tap rate when Tap assist is active (holding the button).
 * Tuned so holding steadily lands solidly in B range (and FocusedSession
 * also caps the final grade at B whenever `assist.tapAssist` is true).
 */
export const DEPLOY_MASH_TAP_ASSIST_RATE_HZ = 6.5;
export const DEPLOY_MASH_TAP_ASSIST_INTERVAL_MS = Math.round(
  1_000 / DEPLOY_MASH_TAP_ASSIST_RATE_HZ,
);

export interface DeployMashParams {
  difficulty: number;
  durationMs: number;
  /** Peak bar progress that equals performance = 1.0 (and triggers Ship It!). */
  target: number;
  /** Bar drain rate in progress units per second. */
  drainPerSecond: number;
  /** Progress added per accepted tap. */
  tapGain: number;
  /** Minimum ms between accepted taps (40 ms = 25 taps/s cap). */
  minTapIntervalMs: number;
  /** Auto-tap interval in ms when Tap assist is held. */
  tapAssistIntervalMs: number;
}

export interface DeployMashState {
  progress: number;
  peakProgress: number;
  acceptedTaps: number;
  cappedTaps: number;
  lastAcceptedTapMs: number | null;
  shipped: boolean;
}

export interface DeployTapOutcome {
  state: DeployMashState;
  accepted: boolean;
  justShipped: boolean;
}

export interface DeployReleaseMeta {
  versionTag: string;
  commitHash: string;
}

/**
 * Tuned per difficulty (1-3) so ~7 taps/s over the full round lands at grade A
 * (performance ~0.76-0.78), ~8.3+ taps/s ships the build (S), and holding
 * Tap assist (~6.5 taps/s) lands reliably in B.
 */
const DIFFICULTY_TABLE: readonly {
  durationMs: number;
  target: number;
  drainPerSecond: number;
}[] = [
  { durationMs: DEPLOY_MASH_SHORT_DURATION_MS, target: 52, drainPerSecond: 2.0 },
  { durationMs: DEPLOY_MASH_SHORT_DURATION_MS, target: 46, drainPerSecond: 2.6 },
  { durationMs: DEPLOY_MASH_LONG_DURATION_MS, target: 50, drainPerSecond: 3.2 },
];

export function clampDeployMashDifficulty(difficulty: number): number {
  if (!Number.isFinite(difficulty)) return 1;
  return Math.max(1, Math.min(3, Math.round(difficulty)));
}

export function deployMashDurationFor(difficulty: number): number {
  return DIFFICULTY_TABLE[clampDeployMashDifficulty(difficulty) - 1].durationMs;
}

export function getDeployMashParams(difficulty: number): DeployMashParams {
  const clamped = clampDeployMashDifficulty(difficulty);
  const row = DIFFICULTY_TABLE[clamped - 1];
  return {
    difficulty: clamped,
    durationMs: row.durationMs,
    target: row.target,
    drainPerSecond: row.drainPerSecond,
    tapGain: DEPLOY_MASH_TAP_GAIN,
    minTapIntervalMs: DEPLOY_MASH_MIN_TAP_INTERVAL_MS,
    tapAssistIntervalMs: DEPLOY_MASH_TAP_ASSIST_INTERVAL_MS,
  };
}

export function createDeployMashState(): DeployMashState {
  return {
    progress: 0,
    peakProgress: 0,
    acceptedTaps: 0,
    cappedTaps: 0,
    lastAcceptedTapMs: null,
    shipped: false,
  };
}

/**
 * Advances the bar drain by `dtMs`. Once the build has shipped, the bar stays
 * locked at full. `peakProgress` never decreases.
 */
export function tickDeployMash(
  state: DeployMashState,
  dtMs: number,
  params: Pick<DeployMashParams, "drainPerSecond">,
): DeployMashState {
  if (state.shipped || !Number.isFinite(dtMs) || dtMs <= 0) {
    return state;
  }
  const drain = (dtMs / 1_000) * Math.max(0, params.drainPerSecond);
  const nextProgress = Math.max(0, state.progress - drain);
  if (nextProgress === state.progress) return state;
  return {
    ...state,
    progress: nextProgress,
  };
}

/**
 * Applies a single tap at `nowMs`. Enforces the ~25 taps/s rate cap via
 * `params.minTapIntervalMs`. Once `shipped` is true, further taps are ignored.
 */
export function registerDeployTap(
  state: DeployMashState,
  nowMs: number,
  params: Pick<DeployMashParams, "target" | "tapGain" | "minTapIntervalMs">,
): DeployTapOutcome {
  if (state.shipped || !Number.isFinite(nowMs)) {
    return { state, accepted: false, justShipped: false };
  }

  if (
    state.lastAcceptedTapMs !== null &&
    nowMs - state.lastAcceptedTapMs < params.minTapIntervalMs
  ) {
    return {
      state: {
        ...state,
        cappedTaps: state.cappedTaps + 1,
      },
      accepted: false,
      justShipped: false,
    };
  }

  const target = Math.max(1, params.target);
  const nextProgress = Math.min(target, state.progress + Math.max(0, params.tapGain));
  const nextPeak = Math.max(state.peakProgress, nextProgress);
  const shipped = nextProgress >= target;

  return {
    state: {
      progress: nextProgress,
      peakProgress: nextPeak,
      acceptedTaps: state.acceptedTaps + 1,
      cappedTaps: state.cappedTaps,
      lastAcceptedTapMs: nowMs,
      shipped,
    },
    accepted: true,
    justShipped: shipped && !state.shipped,
  };
}

/** Normalized performance in [0, 1] from peak bar progress vs target. */
export function deployMashPerformance(
  peakProgress: number,
  target: number,
): number {
  if (!Number.isFinite(peakProgress) || !Number.isFinite(target) || target <= 0) {
    return 0;
  }
  return clampPerformance(peakProgress / target);
}

const HEX_CHARS = "0123456789abcdef";

/** Deterministic release tag & commit hash derived from the round seed. */
export function getDeployReleaseMeta(seed: number): DeployReleaseMeta {
  const rng = createSeededRng(seed);
  const major = 1 + Math.floor(rng() * 4);
  const minor = Math.floor(rng() * 20);
  const patch = Math.floor(rng() * 15);
  let hash = "";
  for (let i = 0; i < 6; i += 1) {
    hash += HEX_CHARS[Math.floor(rng() * HEX_CHARS.length)];
  }
  return {
    versionTag: `v${major}.${minor}.${patch}`,
    commitHash: hash,
  };
}
