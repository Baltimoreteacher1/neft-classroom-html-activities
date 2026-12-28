// The conductor: walks a theme bar by bar a little ahead of the clock, thins it out
// while a student is thinking, brings layers in as the world is repaired, and moves the
// harmony home on a success or leaves it hanging on a miss. It asks `play` for sound
// and never touches the simulation, the wall clock or Math.random.

import { barNotes, compile, LAYERS, nearest } from "./music-score.js";
import { THEMES, themeKey } from "./music-themes.js";
import { VOICES, zoneOf } from "./audio-voices.js";

export const AHEAD = 0.5; // seconds of sound always queued
const LATE = 0.08;

/** Gain of each layer by how much of the world is repaired (0-4). */
const MIX = {
  pad: [1, 0.95, 0.9, 0.85, 0.85],
  arp: [0.8, 0.95, 1, 1, 1],
  bass: [0, 0.95, 1, 1, 1],
  melody: [0.8, 0.85, 1, 1, 1],
  drums: [0, 0, 0, 1, 1],
  counter: [0, 0, 0, 0, 1],
};
const THINK = { pad: 0.8, arp: 0.45, bass: 0, melody: 0, drums: 0, counter: 0 };

/** Layer gains for a state. Pure, so the tests can check it. */
export function mix(level, thinking) {
  const l = Math.max(0, Math.min(4, Math.round(level)));
  return Object.fromEntries(LAYERS.map((k) => [k, thinking ? THINK[k] : MIX[k][l]]));
}

/** Every instrument sample a theme will ask for, most needed first. */
export function samplesFor(key) {
  const c = compile(key);
  const seen = new Map();
  for (const [i] of c.order.entries())
    for (let pass = 0; pass < 4; pass++)
      for (const n of barNotes(c, { pass, index: i }).notes) {
        const id = `${n.inst}@${zoneOf(n.inst, n.midi)}`;
        if (!seen.has(id)) seen.set(id, [n.inst, n.midi, pass * 100 + LAYERS.indexOf(n.layer)]);
      }
  for (const kind of ["home", "open"])
    for (const n of barNotes(c, { kind }).notes) {
      const id = `${n.inst}@${zoneOf(n.inst, n.midi)}`;
      if (!seen.has(id)) seen.set(id, [n.inst, n.midi, 50]);
    }
  return [...seen.values()].sort((a, b) => a[2] - b[2]).map(([inst, midi]) => [inst, midi]);
}

export class Conductor {
  /** @param {(note: any, at: number, seconds: number, layer: string) => void} play */
  constructor(play) {
    this.play = play;
    this.key = null;
    this.level = 0;
    this.thinking = false;
    this.queue = [];
    this.past = [];
  }

  start(bed, at) {
    this.key = themeKey(bed);
    this.c = compile(this.key);
    this.pass = 0;
    this.index = 0;
    this.nextBar = at;
    this.queue.length = 0;
    this.past.length = 0;
    this.pending = null;
    this.origin = at;
  }

  stop() {
    this.key = null;
    this.queue.length = 0;
  }

  get theme() {
    return THEMES[this.key];
  }

  /** Queue whole bars and hand over the notes that are due. */
  pump(now) {
    if (!this.key) return;
    // The page slept or a frame ran very long: pick up from here, never rush to catch up.
    if (this.nextBar < now - LATE) {
      this.nextBar = now + 0.05;
      this.queue.length = 0;
    }
    while (this.nextBar < now + AHEAD) this.layBar();
    const m = mix(this.level, this.thinking);
    let k = 0;
    while (k < this.queue.length && this.queue[k].at < now + AHEAD) {
      const n = this.queue[k++];
      if (n.at < now - LATE || !m[n.layer]) continue;
      this.play(n, Math.max(n.at, now), n.seconds, n.layer);
    }
    if (k) this.queue.splice(0, k);
  }

  layBar() {
    const { c } = this;
    const kind = this.pending || "form";
    this.pending = null;
    const bar = barNotes(c, { pass: this.pass, index: this.index, kind });
    const t0 = this.nextBar;
    this.past.push({ at: t0, chord: bar.chord, kind });
    if (this.past.length > 6) this.past.shift();
    // A world not yet repaired only remembers the start of each phrase.
    const hush = kind === "form" && this.level === 0 && this.index % 4 > 1;
    for (const n of bar.notes) {
      if (hush && n.layer === "melody") continue;
      n.at = t0 + n.t * c.unit;
      n.seconds = n.d * c.unit;
      this.queue.push(n);
    }
    this.queue.sort((a, b) => a.at - b.at);
    this.nextBar = t0 + c.barSeconds;
    if (kind === "form" && ++this.index >= c.order.length) {
      this.index = 0;
      this.pass++;
    }
  }

  /**
   * Change the harmony on the next eighth note: "home" (a success) or "open" (a miss).
   * Returns when it lands, so an effect can arrive on the same instant.
   */
  cut(now, kind) {
    if (!this.key) return null;
    const last = this.barAt(now);
    if (last && last.kind === kind && now - last.at < this.c.barSeconds) return null;
    const { unit } = this.c;
    const from = last ? last.at : this.origin;
    let at = from + Math.ceil((now + 0.09 - from) / unit) * unit;
    if (!(at > now)) at = now + 0.12;
    this.queue.length = 0;
    // Bars already laid beyond the cut never happened.
    while (this.past.length && this.past.at(-1).at >= at - 1e-6) {
      const undone = this.past.pop();
      if (undone.kind === "form") this.index = (this.index || this.c.order.length) - 1;
    }
    this.nextBar = at;
    this.pending = kind;
    if (kind === "home") {
      // Go on from the top of the next section.
      do this.index = (this.index + 1) % this.c.order.length;
      while (this.c.order[this.index][1] !== 0);
      if (this.index === 0) this.pass++;
    } else this.index -= this.index % 4;
    return at;
  }

  barAt(t) {
    for (let i = this.past.length - 1; i >= 0; i--) if (this.past[i].at <= t) return this.past[i];
    return this.past[0] || null;
  }

  /** Harmony under a moment, for tuning effects. Works with the music off too. */
  harmony(t) {
    const c = this.c || compile("plant");
    const chord = (this.key && this.barAt(t)?.chord) || c.home.chord;
    return {
      near: (m) => nearest(chord.pcs, m),
      home: (m) => nearest(c.home.chord.pcs, m),
      open: (m) => nearest(c.open.chord.pcs, m),
    };
  }
}

export const releaseOf = (inst) => VOICES[inst].release ?? 0.1;
