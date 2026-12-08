// Microphone loudness for the voice-mic animation (rive/voice-mic/contract.json, property `level`).
// Pure functions, no DOM and no audio APIs: the recorder hands over the AnalyserNode's time-domain bytes
// (0..255, silence = 128) and gets back one number between 0 and 1. Only that number leaves this module, so the
// animation never sees audio. Tested in tools/voice-mic-rive.test.mjs.

/** Defaults: speech RMS sits around 0.03-0.25 of full scale, so a floor and a gain spread it over 0..1. */
export const LEVEL_DEFAULTS = Object.freeze({ floor: 0.01, gain: 5, attack: 0.5, release: 0.15 });

const clamp01 = (v) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/** Root mean square of byte samples centred on 128, as a fraction of full scale (0..1). Empty input is 0. */
export function rmsOf(samples) {
  const n = samples?.length || 0;
  if (!n) return 0;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const v = Number(samples[i]);
    if (!Number.isFinite(v)) continue;
    const x = (v - 128) / 128;
    sum += x * x;
    count++;
  }
  return count ? clamp01(Math.sqrt(sum / count)) : 0;
}

/** Maps a raw RMS to the 0..1 level the rings show: room noise below `floor` reads as 0, loud speech as 1. */
export function levelFromRms(
  rms,
  { floor = LEVEL_DEFAULTS.floor, gain = LEVEL_DEFAULTS.gain } = {},
) {
  return clamp01((clamp01(rms) - floor) * gain);
}

/**
 * One smoothing step: rises quickly (`attack`) so a syllable shows at once, falls slowly (`release`) so the rings
 * settle instead of flickering. Both are fractions of the gap closed per frame.
 */
export function smoothLevel(
  prev,
  next,
  { attack = LEVEL_DEFAULTS.attack, release = LEVEL_DEFAULTS.release } = {},
) {
  const p = clamp01(prev);
  const n = clamp01(next);
  const k = n > p ? attack : release;
  return clamp01(p + (n - p) * clamp01(k));
}

/** A stateful meter for one recording: push(samples) returns the smoothed level; reset() returns to 0. */
export function createLevelMeter(opts = {}) {
  let value = 0;
  return {
    push(samples) {
      value = smoothLevel(value, levelFromRms(rmsOf(samples), opts), opts);
      return value;
    },
    reset() {
      value = 0;
    },
    get value() {
      return value;
    },
  };
}
