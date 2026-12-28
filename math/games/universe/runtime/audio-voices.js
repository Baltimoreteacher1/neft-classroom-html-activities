// The instruments. Each is computed once into a short sample (no audio files), then
// played back through a cheap source > filter > gain chain, which an old Chromebook
// can afford far better than live oscillators. Pure number work: runs in node too.

const RATE = 32000;
export const SR = RATE;
const TAU = Math.PI * 2;
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function noiseGen(seed) {
  let s = seed || 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s / 2147483647) * 2 - 1;
  };
}

/** Struck body: a sum of decaying partials [ratio, amplitude, seconds to -60 dB]. */
function modal(out, f, parts, gain = 1, at = 0) {
  for (const [ratio, amp, t60] of parts) {
    const w = (TAU * f * ratio) / SR;
    if (w > 2.7) continue;
    const r = Math.exp(-6.9 / (t60 * SR));
    const c = 2 * r * Math.cos(w);
    const rr = r * r;
    let y2 = 0;
    let y1 = gain * amp * Math.sin(w) * r;
    for (let i = at + 1; i < out.length; i++) {
      out[i] += y1;
      const y = c * y1 - rr * y2;
      y2 = y1;
      y1 = y;
    }
  }
  return out;
}

/** Noise through a one-pole band (between `lo` and `hi` Hz) with an exponential decay. */
function burst(out, { lo, hi, t60, gain, attack = 0.001, seed = 9, at = 0, sr = SR }) {
  const rnd = noiseGen(seed);
  const a = 1 - Math.exp((-TAU * hi) / sr);
  const b = 1 - Math.exp((-TAU * lo) / sr);
  const r = Math.exp(-6.9 / (t60 * sr));
  const n = Math.max(1, attack * sr);
  let l = 0;
  let l2 = 0;
  let h = 0;
  let e = gain;
  for (let i = at; i < out.length; i++) {
    l += a * (rnd() - l);
    l2 += a * (l - l2);
    h += b * (l2 - h);
    out[i] += (l2 - h) * e * Math.min(1, (i - at) / n);
    e *= r;
  }
  return out;
}

/** Fade the last few ms, remove DC, bring the peak to 1. */
function finish(out, fade = 0.02) {
  let mean = 0;
  for (const x of out) mean += x;
  mean /= out.length;
  let peak = 1e-9;
  const n = Math.min(out.length, Math.round(fade * SR));
  const lead = 24;
  for (let i = 0; i < out.length; i++) {
    let x = out[i] - mean;
    if (i < lead) x *= i / lead;
    if (i >= out.length - n) x *= (out.length - 1 - i) / n;
    out[i] = x;
    if (Math.abs(x) > peak) peak = Math.abs(x);
  }
  for (let i = 0; i < out.length; i++) out[i] /= peak;
  return out;
}

/** Plucked string: a delay line with a tuned loop, a pick position and a wooden body. */
function string(f, { t60, soft, pick = 0.18, dur, body = 0.35, bodyHz = [118, 214, 405] }) {
  const out = new Float32Array(Math.round(dur * SR));
  const period = SR / f;
  // The loop filter itself delays by `s` samples; the allpass makes up the fraction.
  const s = soft;
  let N = Math.floor(period - s);
  let frac = period - s - N;
  if (frac < 0.2) {
    frac += 1;
    N -= 1;
  }
  const ap = (1 - frac) / (1 + frac);
  const line = new Float32Array(N);
  const rnd = noiseGen(77);
  let l = 0;
  for (let i = 0; i < N; i++) {
    const x = i / N;
    const tri = x < pick ? x / pick : (1 - x) / (1 - pick);
    l += 0.55 * (rnd() - l);
    line[i] = (tri - 0.5) * 1.1 + l * 0.55;
  }
  let mean = 0;
  for (const x of line) mean += x;
  for (let i = 0; i < N; i++) line[i] -= mean / N;
  const g = Math.exp(-6.9 / (t60 * f));
  let p = 0;
  let prev = 0;
  let ax = 0;
  let ay = 0;
  for (let i = 0; i < out.length; i++) {
    const x = line[p];
    out[i] = x;
    const y = g * ((1 - s) * x + s * prev);
    prev = x;
    const z = ap * (y - ay) + ax;
    ax = y;
    ay = z;
    line[p] = z;
    if (++p === N) p = 0;
  }
  if (body) {
    const dry = out.slice();
    for (const bf of bodyHz) {
      const r = Math.exp((-Math.PI * bf * 0.16) / SR);
      const c = 2 * r * Math.cos((TAU * bf) / SR);
      const k = (1 - r) * body * 6;
      let y1 = 0;
      let y2 = 0;
      for (let i = 0; i < out.length; i++) {
        const y = k * dry[i] + c * y1 - r * r * y2;
        y2 = y1;
        y1 = y;
        out[i] += y;
      }
    }
  }
  return finish(out, 0.05);
}

const TABLE = 2048;
function table(harmonics) {
  const t = new Float32Array(TABLE + 1);
  harmonics.forEach((a, k) => {
    if (a) for (let i = 0; i <= TABLE; i++) t[i] += a * Math.sin((TAU * (k + 1) * i) / TABLE + k * k * 0.7);
  });
  return t;
}

/** Harmonic series for a waveform, shaped by a formant curve and kept under Nyquist. */
function series(f, n, amp, formants = []) {
  const out = [];
  for (let k = 1; k <= n && k * f < SR * 0.42; k++) {
    let a = amp(k);
    let boost = formants.length ? 0.45 : 1;
    for (const [c, w, g] of formants) boost += g * Math.exp(-(((k * f - c) / w) ** 2));
    out.push(a * boost);
  }
  return out;
}

const LOOP = 3; // seconds; every pitch, vibrato and drift below completes whole cycles in it
const HEAD = 0.75; // seconds before the loop: the vibrato arrives, the breath settles

/** Held voice: detuned players reading one wave, vibrato that arrives late, breath. Loops seamlessly. */
function held(f, wave, { players, vib = 0, rate = 5, breath = null, channels = 1, drift = 0, half = false }) {
  // Voices that live under 3 kHz are computed at half the rate: half the work and memory.
  const SR = half ? RATE / 2 : RATE;
  const total = Math.round((HEAD + LOOP) * SR);
  const loop = LOOP * SR;
  const head = total - loop;
  const chans = [];
  for (let ch = 0; ch < channels; ch++) {
    const out = new Float32Array(total);
    players.forEach((cents, k) => {
      if (channels === 2 && k % 2 !== ch && k !== 0) return;
      const cyc = Math.round(f * 2 ** (cents / 1200) * LOOP);
      const step = cyc / loop;
      const vr = (Math.round((rate + k * 0.37) * LOOP) / loop) * TAU;
      const depth = (vib * f) / (rate * TAU) || 0;
      const dr = ((1 + (k % 2)) / loop) * TAU;
      const ph0 = (k * 0.381 + ch * 0.17) % 1;
      for (let i = 0; i < total; i++) {
        const on = i < head ? (i / head) ** 2 : 1;
        let ph = ph0 + step * i + depth * on * Math.sin(vr * i) + 0.5;
        if (drift) ph += drift * Math.sin(dr * i + k);
        ph = (ph - Math.floor(ph)) * TABLE;
        const j = ph | 0;
        out[i] += wave[j] + (wave[j + 1] - wave[j]) * (ph - j);
      }
    });
    if (breath) {
      const air = burst(new Float32Array(total + 4000), { ...breath, t60: 1e6, attack: 0.02, seed: 31 + ch, sr: SR });
      // Crossfade the end of the breath into what precedes the loop, so it joins.
      const X = 4000; // samples
      for (let i = total - X; i < total; i++) {
        const k = (i - (total - X)) / X;
        air[i] = air[i] * Math.cos((k * Math.PI) / 2) + air[i - loop] * Math.sin((k * Math.PI) / 2);
      }
      for (let i = 0; i < total; i++) out[i] += air[i];
    }
    chans.push(out);
  }
  let mean = 0;
  let sq = 0;
  for (const o of chans) for (const x of o) (mean += x), (sq += x * x);
  const len = total * channels;
  mean /= len;
  const k = 0.25 / Math.sqrt(sq / len);
  for (const o of chans) for (let i = 0; i < total; i++) o[i] = (o[i] - mean) * k;
  return { data: chans, rate: SR, loopStart: HEAD, loopEnd: HEAD + LOOP };
}

const shot = (dur, fill, fade) => {
  const out = new Float32Array(Math.round(dur * SR));
  fill(out);
  return { data: [finish(out, fade)] };
};
const plain = (data) => ({ data: [data] });
const twin = (parts, cents) => [...parts, ...parts.map(([r, a, t]) => [r * 2 ** (cents / 1200), a * 0.8, t * 0.9])];

/**
 * name -> { bake(frequency), gain, attack, release, cut } ; `zone` false = one sample, unpitched.
 * `cut` is the low-pass at full strength in Hz; softer notes are darker.
 */
export const VOICES = {
  // ---- plucked
  guitar: { gain: 0.5, release: 0.22, cut: 5200, bake: (f) => plain(string(f, { t60: 3.2, soft: 0.3, dur: 2.2 })) },
  harp: { gain: 0.62, release: 0.6, cut: 4600, bake: (f) => plain(string(f, { t60: 4.5, soft: 0.42, pick: 0.42, dur: 2.8, body: 0.2 })) },
  uke: { gain: 0.5, release: 0.16, cut: 4800, bake: (f) => plain(string(f, { t60: 1.3, soft: 0.42, pick: 0.3, dur: 1.2, bodyHz: [260, 420, 640] })) },
  pizz: { gain: 0.6, release: 0.2, cut: 3600, bake: (f) => plain(string(f, { t60: 0.7, soft: 0.5, pick: 0.36, dur: 0.9, bodyHz: [190, 300, 480] })) },
  cellopluck: { gain: 0.6, release: 0.25, cut: 2600, bake: (f) => plain(string(f, { t60: 1.4, soft: 0.5, pick: 0.3, dur: 1.4, body: 0.5, bodyHz: [98, 180, 330] })) },
  upright: { gain: 0.6, release: 0.14, cut: 2400, bake: (f) => plain(string(f, { t60: 2.4, soft: 0.5, pick: 0.24, dur: 1.9, body: 0.7, bodyHz: [96, 160, 260] })) },
  // ---- struck
  felt: {
    gain: 0.62, release: 0.5, cut: 3200,
    bake: (f) => shot(3, (o) => {
      const p = [];
      for (let k = 1; k <= 9; k++) p.push([k * Math.sqrt(1 + 0.0004 * k * k), Math.exp(-0.62 * (k - 1)), 4.2 / k ** 0.8]);
      modal(o, f, twin(p, 1.6));
      burst(o, { lo: 90, hi: 700, t60: 0.09, gain: 0.9, attack: 0.004 });
    }, 0.3),
  },
  vibes: { gain: 0.48, release: 0.5, cut: 6000, bake: (f) => shot(2.8, (o) => {
    modal(o, f, [[1, 1, 4.4], [3.98, 0.22, 1.2], [9.9, 0.08, 0.25]]);
    for (let i = 0; i < o.length; i++) o[i] *= 1 - 0.16 * (1 - Math.cos((TAU * 4.6 * i) / SR));
  }, 0.3) },
  marimba: { gain: 0.62, release: 0.3, cut: 4200, bake: (f) => shot(1.1, (o) => {
    modal(o, f, [[1, 1, 1.05], [3.93, 0.3, 0.24], [9.3, 0.12, 0.07]]);
    burst(o, { lo: 300, hi: 1800, t60: 0.03, gain: 0.7 });
  }, 0.1) },
  musicbox: { gain: 0.6, release: 0.6, cut: 7600, bake: (f) => shot(2.2, (o) => {
    modal(o, f, twin([[1, 1, 2.6], [2.02, 0.2, 1.4], [5.2, 0.16, 0.4], [8.9, 0.07, 0.12]], 3));
    burst(o, { lo: 2000, hi: 6000, t60: 0.02, gain: 0.35 });
  }, 0.2) },
  glass: { gain: 0.42, release: 0.9, cut: 7000, bake: (f) => shot(3, (o) =>
    modal(o, f, twin([[1, 1, 4], [2.76, 0.22, 1.7], [5.4, 0.1, 0.6]], 4)), 0.4) },
  // ---- blown and bowed (looped)
  flute: { gain: 0.6, attack: 0.07, release: 0.16, cut: 4200, bake: (f) =>
    held(f, table(series(f, 6, (k) => [1, 0.42, 0.2, 0.07, 0.03, 0.015][k - 1])), {
      players: [0], vib: 0.011, rate: 5, breath: { lo: 900, hi: 3600, gain: 0.55 } }) },
  reed: { gain: 0.52, attack: 0.045, release: 0.12, cut: 3000, bake: (f) =>
    held(f, table(series(f, 14, (k) => (k % 2 ? 1 : 0.22) / k ** 1.15, [[1400, 500, 0.7]])), {
      players: [0, 4], vib: 0.006, rate: 4.7, breath: { lo: 700, hi: 2400, gain: 0.22 } }) },
  fiddle: { gain: 0.46, attack: 0.08, release: 0.18, cut: 4200, bake: (f) =>
    held(f, table(series(f, 22, (k) => 1 / k ** 1.1, [[480, 160, 0.7], [1100, 350, 0.6], [2700, 700, 0.5]])), {
      players: [0, 5, -5], vib: 0.012, rate: 5.4, breath: { lo: 1800, hi: 5000, gain: 0.16 } }) },
  cello: { gain: 0.5, attack: 0.22, release: 0.35, cut: 2400, bake: (f) =>
    held(f, table(series(f, 20, (k) => 1 / k ** 1.15, [[250, 110, 0.8], [600, 200, 0.6], [1500, 500, 0.3]])), {
      players: [0, 5, -5], vib: 0.009, rate: 4.8, breath: { lo: 1200, hi: 3000, gain: 0.12 } }) },
  // ---- bass voices
  round: { gain: 0.72, attack: 0.02, release: 0.18, cut: 900, bake: (f) => held(f, table([1, 0.6, 0.36, 0.2, 0.1, 0.05]), { players: [0, 3], drift: 0.02, half: true }) },
  reedbass: { gain: 0.66, attack: 0.018, release: 0.1, cut: 1100, bake: (f) => held(f, table(series(f, 16, (k) => 1 / k ** 0.9)), { players: [0, 5], drift: 0.02, half: true }) },
  cellobass: { gain: 0.7, attack: 0.4, release: 0.6, cut: 1100, bake: (f) => held(f, table(series(f, 16, (k) => 1 / k)), { players: [0, 5, -5], vib: 0.005, rate: 4.4, breath: { lo: 500, hi: 1600, gain: 0.1 }, half: true }) },
  // ---- pads (stereo, looped)
  warm: { gain: 0.3, attack: 0.5, release: 0.7, cut: 1500, bake: (f) => held(f, table(series(f, 14, (k) => 1 / k ** 1.3)), { players: [0, 6, -6, -11, 11], drift: 0.12, channels: 2, half: true }) },
  strings: { gain: 0.3, attack: 0.45, release: 0.7, cut: 2300, bake: (f) => held(f, table(series(f, 18, (k) => 1 / k ** 1.1, [[500, 200, 0.4], [1200, 400, 0.4]])), { players: [0, 8, -8, -13, 13], vib: 0.004, rate: 4.9, drift: 0.08, channels: 2, half: true }) },
  air: { gain: 0.32, attack: 0.8, release: 1.1, cut: 2000, bake: (f) => held(f, table(series(f, 10, (k) => 1 / k ** 1.7, [[650, 180, 1.2], [1100, 250, 0.6]])), { players: [0, 7, -7, -13, 13], drift: 0.2, breath: { lo: 700, hi: 1900, gain: 0.5 }, channels: 2, half: true }) },
  // ---- percussion
  "drum-k": { gain: 0.6, one: 1, bake: () => shot(0.3, (o) => {
    let ph = 0;
    for (let i = 0; i < o.length; i++) {
      const s = i / SR;
      ph += (58 + 95 * Math.exp(-s * 42)) / SR;
      o[i] += Math.sin(TAU * ph) * Math.exp(-s * 17);
    }
    burst(o, { lo: 150, hi: 900, t60: 0.03, gain: 0.7 });
  }) },
  "drum-s": { gain: 0.34, one: 1, bake: () => shot(0.26, (o) => burst(burst(o, { lo: 1400, hi: 5200, t60: 0.2, gain: 1, attack: 0.006 }), { lo: 300, hi: 1200, t60: 0.05, gain: 0.6 })) },
  "drum-h": { gain: 0.16, one: 1, bake: () => shot(0.1, (o) => burst(o, { lo: 4200, hi: 9000, t60: 0.075, gain: 1, attack: 0.008 })) },
  "drum-w": { gain: 0.3, one: 1, bake: () => shot(0.18, (o) => modal(o, 780, [[1, 1, 0.12], [2.6, 0.4, 0.05], [4.3, 0.15, 0.03]])) },
  "drum-m": { gain: 0.15, one: 1, bake: () => shot(0.4, (o) => modal(o, 1900, [[1, 1, 0.3], [1.51, 0.6, 0.22], [2.27, 0.4, 0.14]])) },
  // ---- raw material for effects
  metal: { gain: 0.5, cut: 9000, bake: (f) => shot(1.6, (o) => {
    modal(o, f, [[1, 1, 1.5], [2.0, 0.35, 1.1], [2.74, 0.5, 0.7], [4.1, 0.3, 0.4], [5.43, 0.25, 0.22]]);
    burst(o, { lo: 1500, hi: 6000, t60: 0.02, gain: 0.8 });
  }, 0.2) },
  wood: { gain: 0.6, cut: 7000, bake: (f) => shot(0.45, (o) => {
    modal(o, f, [[1, 1, 0.26], [1.72, 0.5, 0.16], [2.9, 0.4, 0.09], [4.6, 0.2, 0.04]]);
    burst(o, { lo: 400, hi: 2600, t60: 0.02, gain: 0.8 });
  }) },
  thud: { gain: 0.9, one: 1, bake: () => shot(0.55, (o) => {
    let ph = 0;
    for (let i = 0; i < o.length; i++) {
      const s = i / SR;
      ph += (84 + 100 * Math.exp(-s * 26)) / SR;
      // The second and third partials are what a laptop speaker can actually move.
      o[i] += (0.8 * Math.sin(TAU * ph) + 0.6 * Math.sin(TAU * 2 * ph) + 0.35 * Math.sin(TAU * 3 * ph)) * Math.exp(-s * 12);
    }
    burst(o, { lo: 140, hi: 900, t60: 0.2, gain: 1.8 });
  }) },
  click: { gain: 0.5, one: 1, bake: () => shot(0.05, (o) => modal(burst(o, { lo: 900, hi: 7000, t60: 0.014, gain: 1 }), 2100, [[1, 0.5, 0.03], [1.7, 0.3, 0.02]]), 0.01) },
  hiss: { gain: 0.5, one: 1, loop: 1, bake: () => {
    const h = held(200, new Float32Array(TABLE + 1), { players: [0], breath: { lo: 60, hi: 9000, gain: 1 } });
    return h;
  } },
  crackle: { gain: 0.6, one: 1, bake: () => shot(0.55, (o) => {
    const rnd = noiseGen(5);
    for (let k = 0; k < 46; k++) {
      const x = (rnd() + 1) / 2;
      const at = Math.floor(x * x * 0.42 * SR);
      const c = 1600 + (rnd() + 1) * 1700;
      modal(o, c, [[1, 0.3 + 0.35 * (rnd() + 1), 0.012 + 0.01 * (rnd() + 1)]], 1 - x * 0.7, at);
    }
    burst(o, { lo: 1200, hi: 6000, t60: 0.4, gain: 0.5, attack: 0.05 });
  }) },
  bubbles: { gain: 0.55, one: 1, bake: () => shot(1.3, (o) => {
    const rnd = noiseGen(21);
    for (let k = 0; k < 34; k++) {
      const at = Math.floor(((k + 0.5 + rnd() * 0.5) / 36) * 1.1 * SR);
      const f = 420 * 2 ** ((rnd() + 1) * 0.9);
      const n = Math.floor((0.03 + 0.025 * (rnd() + 1)) * SR);
      const a = 0.35 + 0.3 * (rnd() + 1);
      let ph = 0;
      for (let i = 0; i < n && at + i < o.length; i++) {
        const x = i / n;
        ph += (f * (1 + 0.55 * x)) / SR;
        o[at + i] += a * Math.sin(TAU * ph) * Math.sin(Math.PI * Math.sqrt(x)) * (1 - x);
      }
    }
    burst(o, { lo: 500, hi: 2600, t60: 2.4, gain: 0.5, attack: 0.12 });
  }, 0.25) },
  motor: { gain: 0.5, one: 1, loop: 1, bake: () =>
    held(73.4, table(series(73.4, 24, (k) => (k % 4 === 0 ? 1.5 : 1) / k ** 0.95, [[300, 120, 0.9], [900, 300, 0.5]])), {
      players: [0, 9, -8], vib: 0.02, rate: 11, breath: { lo: 200, hi: 1500, gain: 0.7 } }) },
};

/** One sample every five semitones: at most two and a half steps of stretch. */
export const zoneOf = (name, midi) => (VOICES[name].one ? 60 : Math.round(midi / 5) * 5);

/** Lazy store of computed samples as AudioBuffers. Works ahead in a worker where it can. */
export class Bank {
  constructor(ctx, offThread = false) {
    this.ctx = ctx;
    this.map = new Map();
    this.asked = new Set();
    this.worker = null;
    this.failed = !offThread;
  }

  store(key, zone, raw) {
    const buffer = this.ctx.createBuffer(raw.data.length, raw.data[0].length, raw.rate || SR);
    raw.data.forEach((d, i) => buffer.copyToChannel(d, i));
    const s = { buffer, zone, loopStart: raw.loopStart, loopEnd: raw.loopEnd };
    this.map.set(key, s);
    this.asked.delete(key);
    return s;
  }

  /** The sample now, computing it here if it is not in yet. */
  get(name, midi) {
    const zone = zoneOf(name, midi);
    const key = `${name}@${zone}`;
    return this.map.get(key) || this.store(key, zone, VOICES[name].bake(hz(zone)));
  }

  has(name, midi) {
    return this.map.has(`${name}@${zoneOf(name, midi)}`);
  }

  /** Ask for samples ahead of time: in a worker, or one per idle moment on this thread. */
  warm(list) {
    for (const [name, midi] of list) {
      const zone = zoneOf(name, midi);
      const key = `${name}@${zone}`;
      if (this.map.has(key) || this.asked.has(key)) continue;
      this.asked.add(key);
      if (!this.worker && !this.failed) this.hire();
      if (this.worker) this.worker.postMessage({ key, name, zone });
    }
    if (this.failed) this.trickle();
  }

  hire() {
    try {
      const w = new Worker(new URL("./audio-worker.js", import.meta.url), { type: "module" });
      w.onmessage = ({ data }) => {
        if (!this.map.has(data.key)) this.store(data.key, data.zone, data.raw);
        this.asked.delete(data.key);
      };
      w.onerror = () => this.fire();
      this.worker = w;
    } catch {
      this.failed = true;
    }
  }

  fire() {
    this.worker?.terminate();
    this.worker = null;
    this.failed = true;
    this.trickle();
  }

  trickle() {
    if (this.timer || !this.asked.size) return;
    this.timer = setTimeout(() => {
      this.timer = 0;
      const key = this.asked.values().next().value;
      if (!key) return;
      const [name, zone] = key.split("@");
      this.asked.delete(key);
      try {
        this.get(name, +zone);
      } catch {
        /* a missing instrument is only a missing sound */
      }
      this.trickle();
    }, 24);
  }

  get bytes() {
    let n = 0;
    for (const s of this.map.values()) n += s.buffer.length * s.buffer.numberOfChannels * 4;
    return n;
  }
}

/** The room: an exponentially darkening stereo tail with a few early reflections. */
export function roomImpulse(sampleRate, seconds = 1.5) {
  const n = Math.round(sampleRate * seconds);
  return [0, 1].map((ch) => {
    const rnd = noiseGen(101 + ch * 57);
    const out = new Float32Array(n);
    let lp = 0;
    let hp = 0;
    let e = 0;
    for (let i = 0; i < n; i++) {
      const s = i / sampleRate;
      const a = 0.62 * Math.exp(-s * 2.2) + 0.05;
      lp += a * (rnd() - lp);
      hp += 0.03 * (lp - hp);
      const env = Math.exp((-6.9 * s) / seconds) * Math.min(1, s / 0.02);
      out[i] = (lp - hp) * env;
    }
    for (const [ms, g] of ch ? [[13, 0.5], [23, -0.36], [37, 0.26]] : [[9, 0.5], [19, 0.36], [31, -0.28]])
      out[Math.round((ms / 1000) * sampleRate)] += g * 0.5;
    for (const x of out) e += x * x;
    const k = 1 / Math.sqrt(e);
    for (let i = 0; i < n; i++) out[i] *= k;
    return out;
  });
}
