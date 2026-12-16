export type Rng = () => number;

/**
 * Small deterministic PRNG (mulberry32). Every simulator run receives its own
 * stream derived from the base seed, so a run is reproducible in isolation and
 * the whole report is identical for the same seed.
 */
export function createSeededRng(seed: number): Rng {
  let state = (seed >>> 0) || 0x9e3779b9;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEED_MULTIPLIER = 2654435761;
const RUN_SALT = 2246822519;

/** Deterministic per-run seed, independent of how many runs are requested. */
export function deriveRunSeed(baseSeed: number, runIndex: number): number {
  const mixed =
    (Math.imul(baseSeed >>> 0, SEED_MULTIPLIER) ^
      Math.imul(runIndex + 1, RUN_SALT)) >>>
    0;
  return mixed || 1;
}
