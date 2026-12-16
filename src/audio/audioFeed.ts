import { useGameStore } from "../store/useGameStore";
import { subscribeFeedback } from "../feedback/feedbackBus";
import { createAudioDispatcher, sfxGain } from "./audioDispatcher";
import {
  getAudioContext,
  installFirstGestureUnlock,
  isAudioUnlocked,
  unlockAudio,
} from "./audioContext";
import { synthesizeSound } from "./synth";
import type { SoundId } from "./sounds";

let unsubscribe: (() => void) | null = null;

function playNow(id: SoundId, gain: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  synthesizeSound(ctx, id, gain);
}

/**
 * Connects the feedback bus to sound. It also arms the first-gesture unlock, so
 * nothing plays until the player has tapped or pressed a key once.
 */
export function startAudioFeed(): () => void {
  if (unsubscribe) return unsubscribe;
  installFirstGestureUnlock();
  const dispatch = createAudioDispatcher({
    isUnlocked: isAudioUnlocked,
    getSettings: () => useGameStore.getState().settings,
    play: playNow,
  });
  unsubscribe = subscribeFeedback(dispatch);
  return unsubscribe;
}

/**
 * Plays one sound for the Settings preview buttons and the dev list. Clicking
 * a button is itself a gesture, so this also unlocks audio. It respects mute
 * and volume like any other sound.
 */
export function previewSound(id: SoundId): void {
  unlockAudio();
  const gain = sfxGain(useGameStore.getState().settings);
  if (gain <= 0) return;
  playNow(id, gain);
}
