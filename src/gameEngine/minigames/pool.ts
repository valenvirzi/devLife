import type { MinigameContext } from "./focusedSession";

/**
 * Minigame definitions and the pure pool draw (GDD 03). No React in here: the
 * component for each id is registered in `components/minigames/components.ts`.
 */

export type MinigameParamValue = number | string | boolean;
export type MinigameParams = Record<string, MinigameParamValue>;

export interface MinigameVariant {
  id: string;
  titleKey: string;
  /** Extra payoff on top of the definition's own multiplier (Prod Outage: 1.25). */
  payoffMultiplier?: number;
  /** Merged over the base difficulty params. */
  params?: MinigameParams;
}

export interface MinigameDefinition {
  id: string;
  titleKey: string;
  rulesKey: string;
  pools: readonly MinigameContext[];
  /** Round length in ms for a difficulty (1-3); extended time scales it. */
  durationFor: (difficulty: number) => number;
  difficultyParams: (difficulty: number, techKey?: string) => MinigameParams;
  /** Compensates a longer round (Keyword Guess x1.5). */
  payoffMultiplier?: number;
  variants?: readonly MinigameVariant[];
  /** Declares that the game honours the Tap assist setting (Deploy Mash). */
  assist?: "tapAssist";
  /** Only drawn when the dev flag is on (the `debugTap` pipeline test). */
  devOnly?: boolean;
}

export interface MinigameDraw {
  minigameId: string;
  variantId: string | null;
}

export interface PoolDrawInput {
  pool: MinigameContext;
  definitions: readonly MinigameDefinition[];
  unlockedVariants: readonly string[];
  /** Id of the previous draw; never drawn again unless nothing else is eligible. */
  lastMinigameId?: string | null;
  includeDevOnly?: boolean;
  rng: () => number;
}

/** Every eligible entry: each minigame in the pool plus its unlocked variants. */
export function getEligibleDraws(
  input: Omit<PoolDrawInput, "rng" | "lastMinigameId">,
): MinigameDraw[] {
  const draws: MinigameDraw[] = [];
  for (const definition of input.definitions) {
    if (!definition.pools.includes(input.pool)) continue;
    if (definition.devOnly && !input.includeDevOnly) continue;
    draws.push({ minigameId: definition.id, variantId: null });
    for (const variant of definition.variants ?? []) {
      if (input.unlockedVariants.includes(variant.id)) {
        draws.push({ minigameId: definition.id, variantId: variant.id });
      }
    }
  }
  return draws;
}

/**
 * Uniform draw over the eligible entries, never repeating `lastMinigameId`
 * (a variant counts as its base minigame). With a single eligible minigame the
 * repeat is unavoidable and allowed. Returns null when nothing is eligible.
 */
export function drawMinigame(input: PoolDrawInput): MinigameDraw | null {
  const eligible = getEligibleDraws(input);
  if (eligible.length === 0) return null;
  const fresh = input.lastMinigameId
    ? eligible.filter((draw) => draw.minigameId !== input.lastMinigameId)
    : eligible;
  const candidates = fresh.length > 0 ? fresh : eligible;
  const index = Math.min(
    candidates.length - 1,
    Math.floor(input.rng() * candidates.length),
  );
  return candidates[index];
}

/** Small deterministic PRNG (mulberry32) so a round can be replayed from a seed. */
export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getMinigameDefinition(
  definitions: readonly MinigameDefinition[],
  id: string,
): MinigameDefinition | undefined {
  return definitions.find((definition) => definition.id === id);
}

/** Combined payoff of a definition and its drawn variant. */
export function getPayoffMultiplier(
  definition: MinigameDefinition,
  variantId: string | null,
): number {
  const variant = variantId
    ? definition.variants?.find((entry) => entry.id === variantId)
    : undefined;
  return (definition.payoffMultiplier ?? 1) * (variant?.payoffMultiplier ?? 1);
}
