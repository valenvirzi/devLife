/**
 * The v1 sound catalog (GDD 05 · Sound). Every sound is synthesised from these
 * voice descriptions, so there are no asset files. The data is pure, so the
 * recipes can be tested without a browser.
 */

export const SOUND_IDS = [
  "tap",
  "workTick",
  "crit",
  "taskComplete",
  "coinIn",
  "coinOut",
  "purchase",
  "levelUp",
  "perkFlip",
  "perkPick",
  "promotionFanfare",
  "achievementChime",
  "warning",
  "danger",
  "weekWhoosh",
  "minigameSquash",
  "minigameKey",
  "defeatSting",
] as const;

export type SoundId = (typeof SOUND_IDS)[number];

/** An oscillator tone. `to` ramps the pitch exponentially over `dur`. */
export interface ToneVoice {
  kind: "tone";
  wave: OscillatorType;
  /** Start offset in seconds from the sound's start. */
  at: number;
  /** Frequency in Hz at the start. */
  from: number;
  /** Frequency in Hz at the end of `dur`; omit for a steady pitch. */
  to?: number;
  dur: number;
  /** Peak level before the master gain, 0–1. */
  vol: number;
}

/** A filtered noise burst. `from`/`to` sweep the filter frequency. */
export interface NoiseVoice {
  kind: "noise";
  at: number;
  dur: number;
  vol: number;
  filter: BiquadFilterType;
  from: number;
  to?: number;
}

export type Voice = ToneVoice | NoiseVoice;

function tone(
  wave: OscillatorType,
  at: number,
  from: number,
  dur: number,
  vol: number,
  to?: number,
): ToneVoice {
  return { kind: "tone", wave, at, from, dur, vol, ...(to === undefined ? {} : { to }) };
}

function noise(
  at: number,
  dur: number,
  vol: number,
  filter: BiquadFilterType,
  from: number,
  to?: number,
): NoiseVoice {
  return { kind: "noise", at, dur, vol, filter, from, ...(to === undefined ? {} : { to }) };
}

export const SOUND_VOICES: Readonly<Record<SoundId, readonly Voice[]>> = {
  // Tier 0 micro-feedback: soft ticks.
  tap: [tone("square", 0, 880, 0.035, 0.12, 660)],
  workTick: [tone("triangle", 0, 1200, 0.025, 0.1, 1000)],
  // Tier 2 banner: a rising zap with a bell on top.
  crit: [tone("square", 0, 330, 0.18, 0.12, 990), tone("sine", 0.1, 1320, 0.25, 0.18)],
  taskComplete: [
    tone("triangle", 0, 523, 0.14, 0.2),
    tone("triangle", 0.09, 659, 0.14, 0.2),
    tone("triangle", 0.18, 784, 0.26, 0.22),
  ],
  coinIn: [tone("square", 0, 988, 0.09, 0.13), tone("square", 0.06, 1319, 0.16, 0.14)],
  coinOut: [tone("square", 0, 1319, 0.14, 0.12, 659)],
  purchase: [
    tone("triangle", 0, 523, 0.1, 0.18),
    tone("triangle", 0.07, 659, 0.1, 0.18),
    tone("triangle", 0.14, 784, 0.2, 0.2),
    tone("sine", 0.21, 1047, 0.3, 0.12),
  ],
  levelUp: [
    tone("square", 0, 523, 0.08, 0.12),
    tone("square", 0.09, 659, 0.08, 0.12),
    tone("square", 0.18, 784, 0.08, 0.12),
    tone("square", 0.27, 1047, 0.35, 0.16),
  ],
  perkFlip: [
    noise(0, 0.09, 0.18, "bandpass", 1800, 3200),
    tone("triangle", 0.02, 380, 0.09, 0.08, 760),
  ],
  perkPick: [
    tone("sine", 0, 660, 0.16, 0.2),
    tone("sine", 0.08, 990, 0.22, 0.2),
    tone("sine", 0.1, 1980, 0.12, 0.06),
  ],
  promotionFanfare: [
    tone("square", 0, 392, 0.12, 0.16),
    tone("square", 0.12, 523, 0.12, 0.16),
    tone("square", 0.24, 659, 0.12, 0.16),
    tone("square", 0.36, 784, 0.5, 0.18),
  ],
  achievementChime: [tone("sine", 0, 1568, 0.6, 0.22), tone("sine", 0.08, 2093, 0.5, 0.12)],
  warning: [tone("square", 0, 220, 0.1, 0.14), tone("square", 0.16, 220, 0.12, 0.14)],
  danger: [tone("sawtooth", 0, 180, 0.35, 0.16, 90)],
  // Week transition: a 150 ms whoosh (GDD 05 · Week transition).
  weekWhoosh: [noise(0, 0.15, 0.22, "bandpass", 400, 2000)],
  minigameSquash: [
    noise(0, 0.05, 0.2, "highpass", 1200),
    tone("square", 0, 150, 0.09, 0.18, 60),
  ],
  minigameKey: [tone("triangle", 0, 1000, 0.05, 0.14)],
  // Quiet defeat sting: a falling tone, no fanfare (GDD 05 · Reward ladder).
  defeatSting: [
    tone("sawtooth", 0, 392, 0.6, 0.14, 261),
    tone("triangle", 0.3, 196, 0.5, 0.16, 147),
  ],
};

/** How long a sound lasts, in seconds (the end of its last voice). */
export function soundDuration(id: SoundId): number {
  return Math.max(...SOUND_VOICES[id].map((voice) => voice.at + voice.dur));
}
