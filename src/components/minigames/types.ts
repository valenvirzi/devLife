import type { ComponentType } from "react";
import type { FocusedSessionAssist } from "../../gameEngine/minigames/focusedSession";
import type { MinigameParams } from "../../gameEngine/minigames/pool";

/** What the host hands to a minigame component. It owns only input and rendering. */
export interface MinigameComponentProps {
  params: MinigameParams;
  /** Deterministic seed: the same seed and inputs replay the same round. */
  seed: number;
  /** Round length in ms, already scaled by Extended time. */
  durationMs: number;
  assist: FocusedSessionAssist;
  /** Course tech key for Final Project rounds. */
  techKey?: string;
  /** Report a normalized performance in [0, 1] and optional lifetime counter deltas. Call once, at the end of the round. */
  onFinish: (performance: number, counters?: Record<string, number>) => void;
}

export interface MinigameRegistration {
  Component: ComponentType<MinigameComponentProps>;
  /** Optional tiny animated demo shown on the rules screen. */
  Demo?: ComponentType;
}
