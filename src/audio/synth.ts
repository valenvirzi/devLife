import { SOUND_VOICES, type NoiseVoice, type SoundId, type ToneVoice, type Voice } from "./sounds";

/** Fast attack so the transient is not clipped; the rest is an exponential decay. */
const ATTACK_S = 0.005;
const SILENCE = 0.0001;

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** One second of white noise, shared by every noise voice in a context. */
function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseBuffers.get(ctx);
  if (cached) return cached;
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffers.set(ctx, buffer);
  return buffer;
}

function shapeEnvelope(gain: GainNode, start: number, dur: number, vol: number): void {
  gain.gain.setValueAtTime(SILENCE, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + ATTACK_S);
  gain.gain.exponentialRampToValueAtTime(SILENCE, start + dur);
}

function scheduleTone(
  ctx: BaseAudioContext,
  voice: ToneVoice,
  start: number,
  destination: AudioNode,
): void {
  const osc = ctx.createOscillator();
  osc.type = voice.wave;
  osc.frequency.setValueAtTime(voice.from, start);
  if (voice.to !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(voice.to, start + voice.dur);
  }
  const gain = ctx.createGain();
  shapeEnvelope(gain, start, voice.dur, voice.vol);
  osc.connect(gain).connect(destination);
  osc.start(start);
  osc.stop(start + voice.dur + 0.02);
}

function scheduleNoise(
  ctx: BaseAudioContext,
  voice: NoiseVoice,
  start: number,
  destination: AudioNode,
): void {
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = voice.filter;
  filter.frequency.setValueAtTime(voice.from, start);
  if (voice.to !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(voice.to, start + voice.dur);
  }
  const gain = ctx.createGain();
  shapeEnvelope(gain, start, voice.dur, voice.vol);
  source.connect(filter).connect(gain).connect(destination);
  source.start(start);
  source.stop(start + voice.dur + 0.02);
}

/**
 * Plays a catalog sound into `destination` at `gain` (0–1). Nodes stop
 * themselves when their voices end, so nothing is kept after the sound.
 */
export function synthesizeSound(
  ctx: AudioContext,
  id: SoundId,
  gain: number,
  startAt = ctx.currentTime,
): void {
  const out = ctx.createGain();
  out.gain.value = gain;
  out.connect(ctx.destination);
  for (const voice of SOUND_VOICES[id] as readonly Voice[]) {
    const start = startAt + voice.at;
    if (voice.kind === "tone") scheduleTone(ctx, voice, start, out);
    else scheduleNoise(ctx, voice, start, out);
  }
}
