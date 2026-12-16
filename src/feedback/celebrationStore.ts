import { create } from "zustand";
import type { BurstInput, RevealInput } from "./celebrationMap";

export interface QueuedReveal extends RevealInput {
  id: string;
}

export interface QueuedBurst extends BurstInput {
  id: string;
}

/** A chip that flies from a source point to a registered anchor (Perk Draft pick). */
export interface FlightInput {
  label: string;
  anchor: string;
  /** Centre of the source, in viewport pixels. */
  from: { x: number; y: number };
}

export interface QueuedFlight extends FlightInput {
  id: string;
}

interface CelebrationState {
  /** Pending reveals, oldest first. The overlay shows the head. */
  reveals: QueuedReveal[];
  bursts: QueuedBurst[];
  flights: QueuedFlight[];
  enqueueReveal: (input: RevealInput) => void;
  dismissReveal: (id: string) => void;
  addBurst: (input: BurstInput) => void;
  removeBurst: (id: string) => void;
  addFlight: (input: FlightInput) => void;
  removeFlight: (id: string) => void;
}

let nextId = 0;

/**
 * Ephemeral celebration state: the reveal queue, banner bursts and flights.
 * Nothing here is persisted.
 */
export const useCelebrationStore = create<CelebrationState>()((set) => ({
  reveals: [],
  bursts: [],
  flights: [],
  enqueueReveal: (input) =>
    set((state) => ({
      reveals: [...state.reveals, { ...input, id: `reveal-${nextId++}` }],
    })),
  dismissReveal: (id) =>
    set((state) => ({
      reveals: state.reveals.filter((reveal) => reveal.id !== id),
    })),
  addBurst: (input) =>
    set((state) => ({
      bursts: [...state.bursts, { ...input, id: `burst-${nextId++}` }],
    })),
  removeBurst: (id) =>
    set((state) => ({
      bursts: state.bursts.filter((burst) => burst.id !== id),
    })),
  addFlight: (input) =>
    set((state) => ({
      flights: [...state.flights, { ...input, id: `flight-${nextId++}` }],
    })),
  removeFlight: (id) =>
    set((state) => ({
      flights: state.flights.filter((flight) => flight.id !== id),
    })),
}));
