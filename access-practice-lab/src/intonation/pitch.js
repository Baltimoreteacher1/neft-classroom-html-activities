// On-device pitch tracking for the Intonation Mirror (pure JS, no DOM, no network).
//
// YIN (de Cheveigné & Kawahara 2002): difference function, cumulative-mean normalisation, absolute threshold,
// parabolic interpolation. Frames are ~40 ms with a 10 ms hop. A frame is voiced when it is loud enough and its
// best YIN dip is clearly periodic. The voiced track is median-smoothed, octave jumps are folded back, and the
// output is in semitones relative to the speaker's own median, so a high voice and a low voice compare fairly.
// Nothing here is a pronunciation, accent or proficiency measure: it only describes where the voice goes up or down.

export const PITCH_DEFAULTS = Object.freeze({
  fmin: 70,
  fmax: 500,
  windowSec: 0.04,
  hopSec: 0.01,
  threshold: 0.15,
  maxAperiodicity: 0.3,
  silenceRms: 0.01,
});

/** Integer-factor decimation with a boxcar average, so YIN runs on ~16 kHz audio. Returns { samples, sampleRate }. */
export function downsample(samples, sampleRate, target = 16000) {
  const factor = Math.max(1, Math.floor(sampleRate / target));
  if (factor === 1) return { samples, sampleRate };
  const n = Math.floor(samples.length / factor);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    const base = i * factor;
    for (let k = 0; k < factor; k++) sum += samples[base + k];
    out[i] = sum / factor;
  }
  return { samples: out, sampleRate: sampleRate / factor };
}

export function rms(frame, start = 0, end = frame.length) {
  let sum = 0;
  for (let i = start; i < end; i++) sum += frame[i] * frame[i];
  return Math.sqrt(sum / Math.max(1, end - start));
}

/**
 * Pitch of one frame. `frame` must be at least window + tauMax samples; the extra tail is used by the lags.
 * Returns { f0, aperiodicity, rms } with f0 = 0 when the frame is unvoiced.
 */
export function yinFrame(frame, sampleRate, opts = {}) {
  const o = { ...PITCH_DEFAULTS, ...opts };
  const tauMin = Math.max(2, Math.floor(sampleRate / o.fmax));
  const tauMax = Math.min(Math.floor(sampleRate / o.fmin), Math.floor(frame.length / 2));
  const W = frame.length - tauMax;
  const level = rms(frame, 0, W + tauMax);
  if (W < tauMax || level < o.silenceRms) return { f0: 0, aperiodicity: 1, rms: level };
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let j = 0; j < W; j++) {
      const x = frame[j] - frame[j + tau];
      s += x * x;
    }
    d[tau] = s;
  }
  // Cumulative mean normalised difference.
  const c = new Float32Array(tauMax + 1);
  c[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    running += d[tau];
    c[tau] = running > 0 ? (d[tau] * tau) / running : 1;
  }
  // First dip under the threshold (then walk to its local minimum); else the global minimum.
  let best = -1;
  for (let tau = tauMin; tau <= tauMax; tau++) {
    if (c[tau] < o.threshold) {
      while (tau + 1 <= tauMax && c[tau + 1] < c[tau]) tau++;
      best = tau;
      break;
    }
  }
  if (best < 0) {
    let min = Infinity;
    for (let tau = tauMin; tau <= tauMax; tau++)
      if (c[tau] < min) {
        min = c[tau];
        best = tau;
      }
  }
  const aperiodicity = c[best];
  if (aperiodicity > o.maxAperiodicity) return { f0: 0, aperiodicity, rms: level };
  // Parabolic interpolation around the dip for sub-sample accuracy.
  let tau = best;
  if (best > tauMin && best < tauMax) {
    const a = c[best - 1];
    const b = c[best];
    const e = c[best + 1];
    const denom = a + e - 2 * b;
    if (denom !== 0) tau = best + (a - e) / (2 * denom);
  }
  return { f0: sampleRate / tau, aperiodicity, rms: level };
}

/**
 * Raw pitch track over a whole buffer. Returns frames [{ t, f0, rms, aperiodicity }] at `hopSec`.
 * `t` is the frame centre in seconds. Audio is downsampled first.
 */
export function trackPitch(input, inputRate, opts = {}) {
  const o = { ...PITCH_DEFAULTS, ...opts };
  const { samples, sampleRate } = downsample(input, inputRate);
  const win = Math.round(o.windowSec * sampleRate);
  const tauMax = Math.floor(sampleRate / o.fmin);
  const span = Math.max(win, tauMax * 2);
  const hop = Math.max(1, Math.round(o.hopSec * sampleRate));
  const frames = [];
  for (let start = 0; start + span <= samples.length; start += hop) {
    const r = yinFrame(samples.subarray(start, start + span), sampleRate, o);
    frames.push({ t: (start + win / 2) / sampleRate, ...r });
  }
  return frames;
}

/** Running median of width k (odd). Works on plain numbers. */
export function medianFilter(values, k = 5) {
  const half = Math.floor(k / 2);
  return values.map((_, i) => {
    const w = values.slice(Math.max(0, i - half), i + half + 1).sort((a, b) => a - b);
    return w[Math.floor(w.length / 2)];
  });
}

export const median = (values) => {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Hz to semitones relative to a reference (the speaker's own median). */
export const toSemitones = (f0, ref) => 12 * Math.log2(f0 / ref);

/**
 * Clean a raw track: drop voiced runs shorter than `minRun` frames, fold octave jumps against a local median,
 * then median-smooth each voiced run. Returns frames with `f0` (0 = unvoiced) and `st` (semitones vs the median).
 */
export function cleanTrack(frames, { minRun = 3, smooth = 5 } = {}) {
  const out = frames.map((f) => ({ ...f }));
  // Short voiced blips are usually noise or a consonant burst.
  let i = 0;
  while (i < out.length) {
    if (!out[i].f0) {
      i++;
      continue;
    }
    let j = i;
    while (j < out.length && out[j].f0) j++;
    if (j - i < minRun) for (let k = i; k < j; k++) out[k].f0 = 0;
    i = j;
  }
  const voiced = out.filter((f) => f.f0);
  if (!voiced.length) return { frames: out.map((f) => ({ ...f, st: null })), ref: 0 };
  const ref0 = median(voiced.map((f) => f.f0));
  // Octave folding: a frame an octave off the overall median is almost always a halving/doubling error.
  for (const f of voiced) {
    const d = toSemitones(f.f0, ref0);
    if (d > 9) f.f0 /= 2;
    else if (d < -9) f.f0 *= 2;
  }
  // Median-smooth inside each voiced run.
  i = 0;
  while (i < out.length) {
    if (!out[i].f0) {
      i++;
      continue;
    }
    let j = i;
    while (j < out.length && out[j].f0) j++;
    const sm = medianFilter(
      out.slice(i, j).map((f) => f.f0),
      smooth,
    );
    for (let k = i; k < j; k++) out[k].f0 = sm[k - i];
    i = j;
  }
  const ref = median(out.filter((f) => f.f0).map((f) => f.f0));
  return { frames: out.map((f) => ({ ...f, st: f.f0 ? toSemitones(f.f0, ref) : null })), ref };
}

/** Full analysis of a recording: cleaned track plus the voiced span. */
export function analyzePitch(samples, sampleRate, opts = {}) {
  const raw = trackPitch(samples, sampleRate, opts);
  const { frames, ref } = cleanTrack(raw);
  const voiced = frames.filter((f) => f.st !== null);
  const first = voiced[0]?.t ?? 0;
  const last = voiced.at(-1)?.t ?? 0;
  return { frames, ref, voicedCount: voiced.length, span: [first, last] };
}
