import { create } from "zustand";
import type { FloaterInput } from "./floaterMap";

export interface Floater extends FloaterInput {
  id: string;
  /** Start offset, so several floaters on one anchor stagger instead of stacking. */
  delayMs: number;
}

/** One floater rises and fades over this long (GDD 05: 700 ms). */
export const FLOATER_DURATION_MS = 700;
/** Gap between floaters that spawn on the same anchor (GDD 05: 60 ms). */
export const FLOATER_STAGGER_MS = 60;
/** Oldest floaters are dropped beyond this, so a busy action cannot flood the screen. */
export const MAX_FLOATERS = 12;

/** Delay for the next floater on an anchor that already has `alreadyOnAnchor` live floaters. */
export function staggerDelayFor(alreadyOnAnchor: number): number {
  return alreadyOnAnchor * FLOATER_STAGGER_MS;
}

interface FloaterState {
  floaters: Floater[];
  addFloaters: (inputs: readonly FloaterInput[]) => void;
  removeFloater: (id: string) => void;
}

let nextId = 0;

export const useFloaterStore = create<FloaterState>()((set) => ({
  floaters: [],
  addFloaters: (inputs) =>
    set((state) => {
      if (inputs.length === 0) return state;
      const live = [...state.floaters];
      const added: Floater[] = [];
      for (const input of inputs) {
        const alreadyOnAnchor = live.filter((floater) => floater.anchor === input.anchor).length;
        const floater: Floater = {
          ...input,
          id: `floater-${nextId++}`,
          delayMs: staggerDelayFor(alreadyOnAnchor),
        };
        live.push(floater);
        added.push(floater);
      }
      return { floaters: [...state.floaters, ...added].slice(-MAX_FLOATERS) };
    }),
  removeFloater: (id) =>
    set((state) => ({
      floaters: state.floaters.filter((floater) => floater.id !== id),
    })),
}));
