// Audio for the Math Gaming Runtime: original, synthesised, Web Audio only.
//
//   music-themes.js   the eleven themes, as data        music-score.js   theme -> notes (pure)
//   music-player.js   when notes happen, and layers     audio-voices.js  instruments (pure)
//   audio-fx.js       effect recipes (pure)             audio.js         the graph and the public API
//
// Three independent buses (effects, music, narration), each with its own volume in the
// settings menu. The context is created on the first user gesture and never before. Every
// cue is optional: a refused or failing AudioContext leaves the game playing in silence,
// and every cue that carries meaning also has a visual or text equivalent in the shell.
//
// Everything here reads the game and never writes it; its small random variations come
// from a generator of its own.

import { DUCKS, EFFECTS, GAPS, LEVEL, RECIPES, SURFACES } from "./audio-fx.js";
import { Bank, hz, roomImpulse, VOICES } from "./audio-voices.js";
import { Conductor, mix, samplesFor } from "./music-player.js";
import { LAYERS, lcg } from "./music-score.js";
import { THEMES, themeKey } from "./music-themes.js";

export { EFFECTS, SURFACES };
/** Theme facts by bed name. */
export const AMBIENT = Object.fromEntries(
  Object.entries(THEMES).map(([k, t]) => [k, { root: t.tonic - 12, scale: t.scale, bpm: t.bpm }]),
);

const TRIM = { sfx: 1.15, music: 1.5 };
const SEND = { sfx: 0.2, music: 0.26 };
/** Balance between the layers, before the mix for the current state. */
const PART = { pad: 0.25, arp: 0.34, bass: 0.26, melody: 0.42, drums: 0.36, counter: 0.26 };
const SIDE = { pad: 0, arp: -0.32, bass: 0, melody: 0.12, drums: 0.18, counter: 0.36 };
export const CAPS = { music: 26, sfx: 26, machine: 3 };
const TICK_MS = 120;

/** Counts sounding voices and gives up the one nearest its end when full. Pure bookkeeping. */
export class VoicePool {
  constructor(cap) {
    this.cap = cap;
    this.live = [];
  }

  /** @param {{ start: number, end: number, stop: (t: number, fade: number) => void }} v */
  add(v) {
    this.live = this.live.filter((o) => o.end > v.start);
    while (this.live.length >= this.cap) {
      let k = 0;
      for (let i = 1; i < this.live.length; i++) if (this.live[i].end < this.live[k].end) k = i;
      this.live.splice(k, 1)[0].stop(v.start, 0.02);
    }
    this.live.push(v);
  }

  /** Let go of everything sounding at `t`, and drop what has not begun. */
  release(t, fade) {
    for (const v of this.live) v.stop(t, fade);
    this.live.length = 0;
  }
}

export class AudioBus {
  constructor(volumes) {
    /** @type {AudioContext | null} */
    this.ctx = null;
    this.vol = { sfx: 0.8, music: 0.45, voice: 1, ...(volumes || {}) };
    this.muted = false;
    this.bus = {};
    this.music = null;
    this.rate = new Map();
    this.rnd = lcg(20261221);
    this.pools = { music: new VoicePool(CAPS.music), sfx: new VoicePool(CAPS.sfx) };
    this.machines = new Map();
    this.solved = 0;
    this.explicit = false;
    this.offline = false;
    this.conductor = new Conductor((n, at, seconds, layer) => this.playNote(n, at, seconds, layer));
  }

  // ---------- life ----------
  /** Create or resume the context. Call from a pointer or key handler only. */
  unlock() {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
        if (!Ctor) return;
        this.attach(new Ctor({ latencyHint: "interactive" }));
        this.onHide = () => {
          if (document.hidden) this.ctx?.suspend().catch(() => {});
          else this.ctx?.resume().catch(() => {});
        };
        document.addEventListener("visibilitychange", this.onHide);
      }
      if (this.ctx.state !== "running" && !document.hidden) this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null; // no sound on this device; the game goes on
    }
  }

  /** Build the graph on a context. (The measuring scripts pass an OfflineAudioContext.) */
  attach(ctx, offline = false) {
    this.ctx = ctx;
    this.offline = offline;
    const gain = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    };
    // Master: limiter, its automatic make-up gain undone, then a soft ceiling at -1.2 dBFS.
    const ceiling = ctx.createWaveShaper();
    const N = 2049;
    const curve = new Float32Array(N);
    const TOP = 0.87;
    const KNEE = 0.62;
    for (let i = 0; i < N; i++) {
      const x = ((i / (N - 1)) * 2 - 1) * 2; // input arrives halved, so the curve covers +-2
      const a = Math.abs(x);
      curve[i] = Math.sign(x) * (a < KNEE ? a : KNEE + (TOP - KNEE) * Math.tanh((a - KNEE) / (TOP - KNEE)));
    }
    ceiling.curve = curve;
    ceiling.connect(ctx.destination);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 6;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.14;
    limiter.connect(gain(0.5 * 0.57, ceiling));
    this.master = gain(this.muted ? 0 : 1, limiter);
    // Below 45 Hz there is only cone movement on a laptop.
    const low = ctx.createBiquadFilter();
    low.type = "highpass";
    low.frequency.value = 45;
    low.connect(this.master);

    let room = null;
    if (!this.vol.lowfx) {
      room = ctx.createConvolver();
      room.normalize = false;
      const [l, r] = roomImpulse(ctx.sampleRate, 1.1);
      const ir = ctx.createBuffer(2, l.length, ctx.sampleRate);
      ir.copyToChannel(l, 0);
      ir.copyToChannel(r, 1);
      room.buffer = ir;
      room.connect(low);
    }
    for (const name of ["sfx", "music"]) {
      this.bus[name] = gain(this.vol[name] * TRIM[name], low);
      if (room) this.bus[name].connect(gain(SEND[name], room));
    }
    this.duck = gain(1, this.bus.music);
    this.soften = ctx.createBiquadFilter();
    this.soften.type = "lowpass";
    this.soften.frequency.value = 16000;
    this.soften.Q.value = 0.3;
    this.soften.connect(this.duck);
    this.parts = {};
    for (const k of LAYERS) {
      const side = ctx.createStereoPanner();
      side.pan.value = SIDE[k];
      side.connect(this.soften);
      this.parts[k] = gain(0, side);
    }
    this.bank = new Bank(ctx, !offline && typeof Worker !== "undefined");
    this.applyMix(0.05);
    if (this.pendingBed) this.startMusic(this.pendingBed);
  }

  ready() {
    return !!this.ctx && (this.offline || this.ctx.state === "running");
  }

  setVolume(name, v) {
    this.vol[name] = v;
    const g = this.bus[name];
    if (g && this.ctx) g.gain.setTargetAtTime(v * TRIM[name], this.ctx.currentTime, 0.03);
  }

  /** Everything off or on at one tap; the three volumes keep their settings. */
  setMuted(on) {
    this.muted = !!on;
    if (this.master) this.master.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, 0.02);
    if (on) this.hush();
  }

  // ---------- one voice ----------
  /** Start a computed voice. Times are absolute context times; returns its pool entry. */
  sound(pool, dest, name, midi, at, held, level, o = {}) {
    const ctx = this.ctx;
    const def = VOICES[name];
    const s = this.bank.get(name, midi);
    const src = ctx.createBufferSource();
    src.buffer = s.buffer;
    const rate = def.one ? 1 : hz(midi) / hz(s.zone);
    const [r0 = 1, r1 = 0, rt = 0] = o.rate || [];
    src.playbackRate.setValueAtTime(rate * r0, at);
    if (r1) src.playbackRate.exponentialRampToValueAtTime(rate * r1, at + rt);
    const looped = s.loopEnd !== undefined;
    if (looped) {
      src.loop = true;
      src.loopStart = s.loopStart;
      src.loopEnd = s.loopEnd;
    }
    const g = ctx.createGain();
    const attack = looped ? (o.attack ?? def.attack ?? 0.03) : 0;
    const release = o.release ?? def.release ?? 0.1;
    if (attack) {
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level, at + attack);
    } else g.gain.setValueAtTime(level, at);
    let off = at + Math.max(held, attack + 0.02);
    const natural = looped ? Infinity : at + s.buffer.duration / (rate * Math.min(r0, r1 || r0));
    let end = natural;
    if (off + release < natural) {
      end = off + release;
      g.gain.setValueAtTime(level, off);
      g.gain.linearRampToValueAtTime(level * 0.3, off + release * 0.35);
      g.gain.linearRampToValueAtTime(0, end);
    } else off = natural;
    const f = o.f || (def.cut && ["lowpass", def.cut * (o.bright ?? 1)]);
    if (f) {
      const b = ctx.createBiquadFilter();
      b.type = f[0];
      b.frequency.setValueAtTime(Math.min(f[1], 14000), at);
      if (f[2]) b.frequency.exponentialRampToValueAtTime(f[2], at + (f[3] || held));
      b.Q.value = f[4] ?? 0.6;
      src.connect(b);
      b.connect(g);
    } else src.connect(g);
    g.connect(dest);
    src.start(at, looped && o.attack !== undefined ? 0.2 : 0);
    src.stop(end + 0.01);
    const entry = {
      start: at,
      end,
      stop(t, fade) {
        if (t >= end) return;
        if (t <= at) {
          g.gain.cancelScheduledValues(0);
          g.gain.setValueAtTime(0, 0);
          src.stop(at);
          return;
        }
        const p = g.gain;
        // cancelAndHold is missing in some browsers: a time-constant fade needs no held value.
        if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
        else p.cancelScheduledValues(t);
        p.setTargetAtTime(0, t, fade / 4);
        src.stop(t + fade * 1.6);
        end = t + fade * 1.6;
      },
    };
    pool?.add(entry);
    return entry;
  }

  playNote(n, at, seconds, layer) {
    const def = VOICES[n.inst];
    // Still being computed next door: miss one note rather than hold up a frame.
    if (this.bank.worker && !this.bank.has(n.inst, n.midi)) return;
    this.sound(this.pools.music, this.parts[layer], n.inst, n.midi, at, seconds,
      n.v * def.gain * 1.6 * this.conductor.theme.trim, { bright: 0.75 + 0.6 * n.v });
  }

  // ---------- effects ----------
  /**
   * Play a named effect. Rate-limited per name so held inputs cannot stack hundreds.
   * `where` is optional: a pan from -1 to 1, or { pan } or { x: 0..1 across the screen },
   * with { surface } for "step" and { size: "small" | "medium" | "large" } for "whoosh".
   */
  sfx(name, amount = 1, where = 0) {
    if (!this.ready() || this.vol.sfx <= 0 || this.muted) return;
    const recipe = RECIPES[name];
    if (!recipe) return;
    try {
      const now = this.ctx.currentTime;
      const last = this.rate.get(name);
      if (last !== undefined && now - last < (GAPS[name] || 0.045)) return;
      this.rate.set(name, now);
      const opt = typeof where === "number" ? { pan: where } : where || {};
      const vary = this.rnd;
      let at = now + 0.004;
      const h = this.conductor.harmony(now);
      let land = 0.2;
      if (name === "success" || name === "strain") {
        const t = this.turn(name === "success" ? "home" : "open", now);
        if (t) land = t - at;
      }
      const a = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 1));
      const layers = recipe({ amount: a, near: h.near, home: h.home, open: h.open, r: vary, land, opt });
      const dest = this.place(opt);
      const loud = (0.92 + vary() * 0.16) * (LEVEL[name === "step" ? `step-${opt.surface in SURFACES ? opt.surface : "stone"}` : name] || 1);
      const tune = 1 + (vary() - 0.5) * 0.05;
      for (const l of layers) {
        const def = VOICES[l.v];
        const pitched = !def.one && l.v !== "wood";
        const rate = l.rate ? [...l.rate] : [1];
        // Pitched parts stay in tune; only noise, thuds and wood wander.
        if (!pitched) for (let i = 0; i < 2; i++) if (rate[i]) rate[i] *= tune;
        this.sound(this.pools.sfx, dest, l.v, l.m || 60, at + l.t, l.d, l.g * loud,
          { attack: l.attack, release: l.r, rate, f: l.f });
      }
      const d = DUCKS[name];
      if (d) this.duckFor(d[0], d[1]);
    } catch {
      /* a lost sound is never a lost turn */
    }
  }

  /** A footstep on "stone", "metal", "wood", "grass", "gravel", "felt", "glass", "water" or "paper". */
  step(surface = "stone", where = 0) {
    this.sfx("step", 1, { ...(typeof where === "number" ? { pan: where } : where), surface });
  }

  /** `where` for something at a world x, seen through the game's camera. */
  at(worldX, camera) {
    return { x: (worldX - camera.x) / (camera.viewW || camera.w || 1) };
  }

  place(opt) {
    const pan = opt.pan ?? (opt.x === undefined ? 0 : (opt.x * 2 - 1) * 0.8);
    if (!(Math.abs(pan) > 0.02)) return this.bus.sfx;
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    p.connect(this.bus.sfx);
    return p;
  }

  /**
   * A machine that keeps running: machine("lift", true, { x, pitch: 1, level: 1 }), and
   * machine("lift", false) when it stops. Calling again while it runs moves or retunes it.
   */
  machine(id, on, o = {}) {
    if (!this.ready()) return;
    try {
      const now = this.ctx.currentTime;
      let m = this.machines.get(id);
      if (!on) {
        if (!m) return;
        this.machines.delete(id);
        m.src.playbackRate.setTargetAtTime(0.35 * m.pitch, now, 0.22);
        m.tone.frequency.setTargetAtTime(220, now, 0.2);
        m.g.gain.setTargetAtTime(0, now + 0.15, 0.16);
        m.src.stop(now + 1.3);
        if (o.quiet !== true) this.sfx("land", 0.5, { pan: m.side.pan.value });
        return;
      }
      const pitch = Math.max(0.5, Math.min(2, o.pitch ?? m?.pitch ?? 1));
      const level = 0.11 * Math.max(0, Math.min(1, o.level ?? 1)) * (this.conductor.thinking ? 0.35 : 1);
      const pan = Math.max(-0.85, Math.min(0.85, o.pan ?? (o.x === undefined ? (m?.side.pan.value ?? 0) : (o.x * 2 - 1) * 0.8)));
      if (!m) {
        if (this.machines.size >= CAPS.machine) this.machine(this.machines.keys().next().value, false, { quiet: true });
        const s = this.bank.get("motor", 60);
        const src = this.ctx.createBufferSource();
        src.buffer = s.buffer;
        src.loop = true;
        src.loopStart = s.loopStart;
        src.loopEnd = s.loopEnd;
        const tone = this.ctx.createBiquadFilter();
        tone.type = "lowpass";
        tone.frequency.setValueAtTime(240, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, now);
        const side = this.ctx.createStereoPanner();
        src.connect(tone);
        tone.connect(g);
        g.connect(side);
        side.connect(this.bus.sfx);
        src.playbackRate.setValueAtTime(0.35 * pitch, now);
        src.start(now);
        m = { src, tone, g, side, pitch, level: o.level ?? 1 };
        this.machines.set(id, m);
        this.sfx("tick", 1, { pan });
      }
      m.pitch = pitch;
      m.level = o.level ?? m.level;
      m.src.playbackRate.setTargetAtTime(pitch, now, 0.25);
      m.tone.frequency.setTargetAtTime(1100 * pitch, now, 0.25);
      m.g.gain.setTargetAtTime(level, now, 0.12);
      m.side.pan.setTargetAtTime(pan, now, 0.06);
    } catch {
      /* optional */
    }
  }

  stopMachines() {
    for (const id of [...this.machines.keys()]) this.machine(id, false, { quiet: true });
  }

  // ---------- music ----------
  /** Start a theme. Asking for the one already playing lets it carry on. */
  startMusic(bed) {
    this.pendingBed = bed;
    if (!this.ctx) return;
    this.stopMachines();
    this.think(false);
    const key = themeKey(bed);
    if (this.music && this.conductor.key === key) return;
    try {
      this.stopMusic();
      this.pendingBed = bed;
      this.wait = { key, until: this.ctx.currentTime + 4, needs: samplesFor(key) };
      this.wait.first = this.wait.needs.slice(0, 14);
      if (!this.offline) {
        this.bank.warm(this.wait.needs);
        this.bank.warm(FX_SAMPLES);
        this.music = setInterval(() => this.tick(), TICK_MS);
      } else this.music = 1;
      this.tick();
    } catch {
      this.music = null;
    }
  }

  stopMusic() {
    if (this.music) clearInterval(this.music);
    this.music = null;
    this.pendingBed = null;
    this.wait = null;
    this.conductor.stop();
    if (this.ctx) {
      this.pools.music.release(this.ctx.currentTime, 0.4);
      this.stopMachines();
    }
  }

  /** The scheduler: a few times a second, half a second ahead. */
  tick() {
    if (!this.music || !this.ready()) return;
    try {
      const now = this.ctx.currentTime;
      if (this.wait) {
        const missing = this.wait.first.some(([n, m]) => !this.bank.has(n, m));
        if (missing && now < this.wait.until && !this.offline) return;
        this.conductor.start(this.wait.key, now + 0.12);
        this.wait = null;
      }
      if (this.vol.music <= 0 || this.muted) {
        // Silent: keep no voices running, and start afresh when it is turned up again.
        this.conductor.queue.length = 0;
        this.conductor.nextBar = now + 0.1;
        this.conductor.past.length = 0;
        return;
      }
      this.conductor.pump(now);
    } catch {
      this.stopMusic();
    }
  }

  applyMix(tau = 0.5) {
    if (!this.parts) return;
    const m = mix(this.conductor.level, this.conductor.thinking);
    const now = this.ctx.currentTime;
    for (const k of LAYERS) this.parts[k].gain.setTargetAtTime(m[k] * PART[k], now, tau);
  }

  /**
   * How repaired the world is. layers(2) sets the level directly (0-4); layers(3, 5)
   * means three of five problems solved. Without any call, successes build it.
   */
  layers(solved, total = 0) {
    this.explicit = true;
    this.setLevel(total > 0 ? Math.round((4 * solved) / total) : solved);
  }

  setLevel(level) {
    this.conductor.level = Math.max(0, Math.min(4, Math.round(level) || 0));
    this.applyMix(0.7);
  }

  /** True while a console is open: only the soft chords stay, darker, so a student can think. */
  think(on) {
    on = !!on;
    if (this.conductor.thinking === on) return;
    this.conductor.thinking = on;
    if (!this.ctx) return;
    this.applyMix(on ? 0.25 : 0.6);
    this.soften.frequency.setTargetAtTime(on ? 1400 : 16000, this.ctx.currentTime, on ? 0.2 : 0.5);
    for (const m of this.machines.values())
      m.g.gain.setTargetAtTime(0.11 * m.level * (on ? 0.35 : 1), this.ctx.currentTime, 0.2);
  }

  /** Move the harmony "home" or leave it "open"; sfx("success") and sfx("strain") call this. */
  turn(kind, now = this.ctx.currentTime) {
    if (kind === "home" && !this.explicit) this.setLevel(Math.min(4, Math.floor(++this.solved / 2) + 1));
    if (!this.music || this.wait || this.vol.music <= 0) return null;
    const at = this.conductor.cut(now, kind);
    if (at === null) return null;
    this.pools.music.release(at, kind === "home" ? 0.22 : 0.5);
    this.conductor.pump(now);
    return at;
  }

  /** Lean the music back to `level` for `seconds`. */
  duckFor(level, seconds) {
    if (!this.duck) return;
    const now = this.ctx.currentTime;
    const p = this.duck.gain;
    if (this.talking) level = Math.min(level, 0.35);
    p.cancelScheduledValues(now);
    p.setTargetAtTime(level, now, 0.05);
    p.setTargetAtTime(this.talking ? 0.35 : 1, now + seconds, 0.35);
  }

  // ---------- narration ----------
  /**
   * Optional spoken directions. The caption is always shown by the shell; speech
   * is an extra when the browser has a voice for the language.
   */
  speak(text, lang) {
    if (this.vol.voice <= 0 || this.muted || !("speechSynthesis" in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "es" ? "es-US" : "en-US";
      u.volume = this.vol.voice;
      u.rate = 0.95;
      const id = (this.speech = (this.speech || 0) + 1);
      const done = () => id === this.speech && this.talk(false);
      u.onstart = () => {
        if (id !== this.speech) return;
        this.talk(true);
        // Some browsers never report the end; give the music back anyway.
        clearTimeout(this.speechTimer);
        this.speechTimer = setTimeout(done, 2500 + text.length * 95);
      };
      u.onend = done;
      u.onerror = done;
      speechSynthesis.speak(u);
    } catch {
      /* speech is optional */
    }
  }

  talk(on) {
    this.talking = on;
    if (!this.duck) return;
    const p = this.duck.gain;
    p.cancelScheduledValues(this.ctx.currentTime);
    p.setTargetAtTime(on ? 0.35 : 1, this.ctx.currentTime, on ? 0.08 : 0.4);
  }

  hush() {
    try {
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    } catch {
      /* optional */
    }
    this.speech = (this.speech || 0) + 1;
    if (this.talking) this.talk(false);
  }

  // ---------- plain tones, kept for any caller that wants one ----------
  /** One enveloped oscillator on a bus. `slide` = end frequency for a pitch glide. */
  voice(bus, freq, type, start, dur, peak, slide = 0, filter = 0) {
    if (!this.ready()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.012, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filter || 6000;
    osc.connect(f);
    f.connect(g);
    g.connect(this.bus[bus]);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  /** A short burst of filtered noise. */
  noise(dur, peak, freq, start = 0) {
    if (!this.ready()) return;
    this.sound(this.pools.sfx, this.bus.sfx, "hiss", 60, this.ctx.currentTime + start, dur * 0.3, peak,
      { attack: 0.004, release: dur * 0.7, f: ["bandpass", freq, 0, 0, 1] });
  }
}

/** What the effects need, asked for once the music is ready. */
const FX_SAMPLES = [
  ...["click", "thud", "hiss", "motor", "crackle", "bubbles"].map((v) => [v, 60]),
  ...[35, 40, 45, 50, 55, 85].map((m) => ["wood", m]),
  ...[60, 65, 70, 75].map((m) => ["vibes", m]),
  ...[75, 80, 85, 90].map((m) => ["glass", m]),
  ...[50, 55, 60].map((m) => ["harp", m]),
  ...[65, 70, 75].map((m) => ["marimba", m]),
  ...[60, 70, 75].map((m) => ["metal", m]),
  ...[50, 55].map((m) => ["cello", m]),
  ["reed", 60], ["reed", 70], ["reed", 75],
];
