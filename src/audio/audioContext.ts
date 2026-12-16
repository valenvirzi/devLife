/**
 * The shared AudioContext. It is created only inside a user gesture, because
 * browsers block audio before one (GDD 05 · Sound: no sound before the first
 * gesture). Without Web Audio the module does nothing and throws nothing.
 */

const UNLOCK_EVENTS = ["pointerdown", "keydown", "touchend"] as const;

type UnlockTarget = Pick<Window, "addEventListener" | "removeEventListener">;

let context: AudioContext | null = null;
let unlocked = false;

function createContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

/** Creates (once) and resumes the context. Call it only from a user gesture. */
export function unlockAudio(): void {
  if (unlocked) return;
  unlocked = true;
  context ??= createContext();
  if (context?.state === "suspended") {
    context.resume().catch(() => undefined);
  }
}

/** True once a gesture has unlocked audio and a context exists. */
export function isAudioUnlocked(): boolean {
  return unlocked && context !== null;
}

/** The unlocked context, or null before the first gesture or without Web Audio. */
export function getAudioContext(): AudioContext | null {
  return isAudioUnlocked() ? context : null;
}

/**
 * Unlocks audio on the first pointer, key or touch. The listeners are capture
 * phase, so they run before the click that the gesture caused. Returns a
 * disposer that removes them.
 */
export function installFirstGestureUnlock(
  target: UnlockTarget | undefined = typeof window === "undefined" ? undefined : window,
): () => void {
  if (!target || unlocked) return () => undefined;
  const listenTo = target;
  const detach = () => {
    for (const type of UNLOCK_EVENTS) {
      listenTo.removeEventListener(type, handler, true);
    }
  };
  const handler = () => {
    detach();
    unlockAudio();
  };
  for (const type of UNLOCK_EVENTS) {
    listenTo.addEventListener(type, handler, { capture: true, passive: true });
  }
  return detach;
}
