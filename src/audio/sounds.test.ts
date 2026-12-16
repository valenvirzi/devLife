import { describe, expect, it } from "vitest";
import { SOUND_IDS, SOUND_VOICES, soundDuration } from "./sounds";

describe("sound catalog", () => {
  it("has the 18 v1 sounds from the GDD", () => {
    expect(SOUND_IDS).toHaveLength(18);
    expect(new Set(SOUND_IDS).size).toBe(18);
  });

  it("gives every sound at least one voice with sane values", () => {
    for (const id of SOUND_IDS) {
      const voices = SOUND_VOICES[id];
      expect(voices.length, id).toBeGreaterThan(0);
      for (const voice of voices) {
        expect(voice.at, id).toBeGreaterThanOrEqual(0);
        expect(voice.dur, id).toBeGreaterThan(0);
        expect(voice.vol, id).toBeGreaterThan(0);
        expect(voice.vol, id).toBeLessThanOrEqual(1);
        if (voice.kind === "tone") {
          expect(voice.from, id).toBeGreaterThan(0);
          if (voice.to !== undefined) expect(voice.to, id).toBeGreaterThan(0);
        }
      }
    }
  });

  it("keeps every sound short: a tick is sub-100 ms and nothing runs past 1.5 s", () => {
    for (const id of SOUND_IDS) {
      expect(soundDuration(id), id).toBeLessThanOrEqual(1.5);
    }
    expect(soundDuration("workTick")).toBeLessThan(0.1);
    expect(soundDuration("weekWhoosh")).toBeLessThanOrEqual(0.15);
  });
});
