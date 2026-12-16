import { describe, expect, it, vi } from "vitest";
import type { FeedbackEvent } from "../feedback/feedbackEvents";
import { createAudioDispatcher, SOUND_COOLDOWN_MS, sfxGain } from "./audioDispatcher";
import type { SoundId } from "./sounds";

const LOUD_EVENT: FeedbackEvent = { type: "levelUp", level: 3 };

function setup(overrides: Partial<{
  unlocked: boolean;
  settings: { sfxVolume: number; masterMuted: boolean };
  now: number;
}> = {}) {
  let settings = overrides.settings ?? { sfxVolume: 70, masterMuted: false };
  let now = overrides.now ?? 1000;
  const play = vi.fn<(id: SoundId, gain: number) => void>();
  const dispatch = createAudioDispatcher({
    isUnlocked: () => overrides.unlocked ?? true,
    getSettings: () => settings,
    play,
    now: () => now,
  });
  return {
    dispatch,
    play,
    setSettings: (next: typeof settings) => {
      settings = next;
    },
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("sfxGain", () => {
  it("maps the SFX volume slider to a 0–1 gain", () => {
    expect(sfxGain({ sfxVolume: 70, masterMuted: false })).toBeCloseTo(0.7);
    expect(sfxGain({ sfxVolume: 100, masterMuted: false })).toBe(1);
    expect(sfxGain({ sfxVolume: 0, masterMuted: false })).toBe(0);
  });

  it("clamps out-of-range volumes", () => {
    expect(sfxGain({ sfxVolume: 250, masterMuted: false })).toBe(1);
    expect(sfxGain({ sfxVolume: -20, masterMuted: false })).toBe(0);
  });

  it("is silent when muted, whatever the volume", () => {
    expect(sfxGain({ sfxVolume: 100, masterMuted: true })).toBe(0);
  });

  it("is silent for a non-finite volume rather than a loud default", () => {
    expect(sfxGain({ sfxVolume: Number.NaN, masterMuted: false })).toBe(0);
  });
});

describe("createAudioDispatcher", () => {
  it("plays nothing before the first user gesture", () => {
    const { dispatch, play } = setup({ unlocked: false });
    dispatch(LOUD_EVENT);
    expect(play).not.toHaveBeenCalled();
  });

  it("plays the mapped sound at the current gain once unlocked", () => {
    const { dispatch, play } = setup();
    dispatch(LOUD_EVENT);
    expect(play).toHaveBeenCalledWith("levelUp", 0.7);
  });

  it("gates on mute: a muted player hears nothing", () => {
    const { dispatch, play } = setup({ settings: { sfxVolume: 70, masterMuted: true } });
    dispatch(LOUD_EVENT);
    expect(play).not.toHaveBeenCalled();
  });

  it("gates on volume: zero volume hears nothing", () => {
    const { dispatch, play } = setup({ settings: { sfxVolume: 0, masterMuted: false } });
    dispatch(LOUD_EVENT);
    expect(play).not.toHaveBeenCalled();
  });

  it("applies a settings change to the very next event", () => {
    const { dispatch, play, setSettings, advance } = setup();
    dispatch(LOUD_EVENT);
    advance(SOUND_COOLDOWN_MS);
    setSettings({ sfxVolume: 70, masterMuted: true });
    dispatch(LOUD_EVENT);
    advance(SOUND_COOLDOWN_MS);
    setSettings({ sfxVolume: 30, masterMuted: false });
    dispatch({ type: "levelUp", level: 4 });
    expect(play.mock.calls).toEqual([
      ["levelUp", 0.7],
      ["levelUp", 0.3],
    ]);
  });

  it("stays silent for events with no sound", () => {
    const { dispatch, play } = setup();
    dispatch({ type: "xpGain", amount: 12 });
    expect(play).not.toHaveBeenCalled();
  });

  it("does not stack the same sound within the cooldown", () => {
    const { dispatch, play, advance } = setup();
    dispatch({ type: "progressGained", amount: 1, anchor: "a" });
    advance(SOUND_COOLDOWN_MS - 1);
    dispatch({ type: "progressGained", amount: 1, anchor: "a" });
    expect(play).toHaveBeenCalledTimes(1);
    advance(SOUND_COOLDOWN_MS);
    dispatch({ type: "progressGained", amount: 1, anchor: "a" });
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("does not let one sound's cooldown block a different sound", () => {
    const { dispatch, play } = setup();
    dispatch({ type: "progressGained", amount: 1, anchor: "a" });
    dispatch({ type: "crit", amount: 2 });
    expect(play.mock.calls.map(([id]) => id)).toEqual(["workTick", "crit"]);
  });
});
