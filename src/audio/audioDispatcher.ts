import type { FeedbackEvent } from "../feedback/feedbackEvents";
import type { GameSettings } from "../gameEngine/interfaces/Persistence";
import { feedbackToSounds } from "./audioMap";
import type { SoundId } from "./sounds";

export type SfxSettings = Pick<GameSettings, "sfxVolume" | "masterMuted">;

/**
 * The effective SFX gain (0–1) from the schema v2 settings. Mute wins over the
 * slider. A non-finite volume is treated as silence rather than a loud default.
 */
export function sfxGain(settings: SfxSettings): number {
  if (settings.masterMuted) return 0;
  if (!Number.isFinite(settings.sfxVolume)) return 0;
  return Math.min(1, Math.max(0, settings.sfxVolume / 100));
}

/** Minimum gap between two plays of the same sound, so a batch of hits doesn't stack. */
export const SOUND_COOLDOWN_MS = 40;

export interface AudioDispatcherDeps {
  /** True once the first user gesture has created and resumed the AudioContext. */
  isUnlocked: () => boolean;
  getSettings: () => SfxSettings;
  play: (id: SoundId, gain: number) => void;
  now?: () => number;
  cooldownMs?: number;
}

/**
 * Builds the feedback-bus subscriber for sound. Nothing plays before the first
 * gesture, while muted, or at zero volume. Each sound respects its cooldown.
 */
export function createAudioDispatcher(
  deps: AudioDispatcherDeps,
): (event: FeedbackEvent) => void {
  const now = deps.now ?? (() => Date.now());
  const cooldownMs = deps.cooldownMs ?? SOUND_COOLDOWN_MS;
  const lastPlayed = new Map<SoundId, number>();

  return (event) => {
    if (!deps.isUnlocked()) return;
    const ids = feedbackToSounds(event);
    if (ids.length === 0) return;
    const gain = sfxGain(deps.getSettings());
    if (gain <= 0) return;

    for (const id of ids) {
      const at = now();
      const previous = lastPlayed.get(id);
      if (previous !== undefined && at - previous < cooldownMs) continue;
      lastPlayed.set(id, at);
      deps.play(id, gain);
    }
  };
}
