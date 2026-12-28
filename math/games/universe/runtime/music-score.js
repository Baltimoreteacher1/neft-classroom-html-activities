// Turns a theme (music-themes.js) into notes, one bar at a time. Pure: no Web Audio,
// no clock, no Math.random. The same theme, pass and bar always give the same notes,
// from a generator of its own, so the world's random numbers are never touched.

import { THEMES } from "./music-themes.js";

/** Layers in the order a repaired world earns them. */
export const LAYERS = ["pad", "arp", "bass", "melody", "drums", "counter"];

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITY = {
  "": [0, 4, 7], 5: [0, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], "^7": [0, 4, 7, 11], m7: [0, 3, 7, 10],
  6: [0, 4, 7, 9], add9: [0, 4, 7, 2], sus4: [0, 5, 7], "7sus4": [0, 5, 7, 10], m7b5: [0, 3, 6, 10],
};

function pitchClass(s) {
  let n = PC[s[0]];
  if (n === undefined) throw new Error(`bad note name "${s}"`);
  for (const c of s.slice(1)) n += c === "#" ? 1 : -1;
  return (n + 12) % 12;
}

/** "Dm7b5/Ab" -> { name, root, bass, pcs, upper }. `upper` is what sits above the bass. */
export function parseChord(name) {
  const m = /^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]?))?$/.exec(name);
  const shape = m && QUALITY[m[2]];
  if (!shape) throw new Error(`bad chord "${name}"`);
  const root = pitchClass(m[1]);
  const pcs = shape.map((i) => (root + i) % 12);
  // Above the bass a root a semitone over the major seventh only muddies: leave it to the bass.
  const upper = m[2] === "^7" ? pcs.slice(1) : pcs;
  return { name, root, bass: m[3] ? pitchClass(m[3]) : root, pcs, upper };
}

/** "#7,:3" -> { midi, len } (midi null for a rest). */
export function parseNote(token, theme) {
  const m = /^(?:-|([#b]?)([1-7])([',]*)):(\d+)$/.exec(token);
  if (!m) throw new Error(`bad note "${token}"`);
  if (!m[2]) return { midi: null, len: +m[4] };
  let midi = theme.tonic + theme.scale[m[2] - 1] + (m[1] === "#" ? 1 : m[1] === "b" ? -1 : 0);
  for (const c of m[3]) midi += c === "'" ? 12 : -12;
  return { midi, len: +m[4] };
}

const words = (s) => s.trim().split(/\s+/);
const bars = (s) => s.split("|").map((b) => b.trim());

const cache = new Map();
/** Parse once per theme. */
export function compile(key) {
  let c = cache.get(key);
  if (c) return c;
  const t = THEMES[key];
  const unitsPerBar = t.beats * 2;
  const sections = {};
  for (const [id, s] of Object.entries(t.sections)) {
    sections[id] = {
      id,
      chords: bars(s.chords).map(parseChord),
      melody: bars(s.melody).map((b) => words(b).map((n) => parseNote(n, t))),
      arp: words(s.arp),
      bass: words(s.bass),
      drums: words(s.drums),
    };
  }
  const order = [];
  for (const id of words(t.form)) for (let i = 0; i < sections[id].chords.length; i++) order.push([id, i]);
  c = {
    key, theme: t, sections, order, unitsPerBar,
    unit: 30 / t.bpm,
    barSeconds: (unitsPerBar * 30) / t.bpm,
    seconds: (order.length * unitsPerBar * 30) / t.bpm,
    home: { chord: parseChord(t.homeChord), melody: words(t.home).map((n) => parseNote(n, t)) },
    open: { chord: parseChord(t.open) },
  };
  cache.set(key, c);
  return c;
}

/** Small seeded generator, separate from the simulation's. */
export function lcg(seed) {
  let s = (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0) % 2147483646 || 1;
  for (let i = 0; i < 3; i++) s = (s * 48271) % 2147483647;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const above = (pc, floor) => floor + ((((pc - floor) % 12) + 12) % 12);

/** Chord tones from `floor` upward, `n` of them. */
export function stack(pcs, floor, n) {
  const base = pcs.map((pc) => above(pc, floor)).sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < n; i++) out.push(base[i % base.length] + 12 * Math.floor(i / base.length));
  return out;
}

/** The chord tone nearest to `midi`. */
export function nearest(pcs, midi) {
  let best = midi;
  let gap = 99;
  for (const pc of pcs) {
    const up = above(pc, Math.round(midi) - 6);
    if (Math.abs(up - midi) < gap) {
      gap = Math.abs(up - midi);
      best = up;
    }
  }
  return best;
}

const rubs = (a, b) => {
  const d = Math.abs(a - b);
  return d === 1 || d === 13;
};

const ARP_FLOOR = {
  marimba: 60, guitar: 55, harp: 57, pizz: 60, glass: 72, uke: 62, vibes: 60, cellopluck: 50, felt: 58,
};
const SUSTAINED = new Set(["flute", "reed", "fiddle", "cello"]);

/**
 * Every note of one bar.
 * @param {ReturnType<typeof compile>} c
 * @param {{ pass?: number, index?: number, kind?: "form" | "home" | "open" }} at
 * @returns {{ chord: any, notes: { layer: string, inst: string, midi: number, t: number, d: number, v: number }[] }}
 *   `t` and `d` in eighths from the start of the bar.
 */
export function barNotes(c, { pass = 0, index = 0, kind = "form" } = {}) {
  const t = c.theme;
  const [sid, i] = c.order[index % c.order.length];
  const s = c.sections[sid];
  const U = c.unitsPerBar;
  const form = kind === "form";
  const chord = form ? s.chords[i] : c[kind].chord;
  const rnd = lcg(t.tonic * 7919 + pass * 104729 + index * 131 + (form ? 0 : 17));
  const notes = [];
  const add = (layer, inst, midi, at, d, v) =>
    notes.push({ layer, inst, midi, t: at, d, v: v * (0.92 + rnd() * 0.16) });
  const swing = (u) => (t.swing && u % 1 === 0 && u % 2 === 1 ? u + t.swing : u);

  // Melody. Passes swap the player; the alternate takes phrases of the later passes first.
  const swap = (pass + Math.floor(i / 4) + (sid.endsWith("2") ? 1 : 0)) % 2 === 1 && (pass > 0 || sid !== "A");
  const lead = swap ? t.alt : t.lead;
  const shift = swap ? (t.altOctave ?? t.leadOctave ?? 0) : (t.leadOctave ?? 0);
  const tune = kind === "open" ? [] : form ? s.melody[i] : c.home.melody;
  const sung = [];
  let u = 0;
  for (const n of tune) {
    if (n.midi !== null) {
      const midi = n.midi + shift;
      sung.push({ midi, t: u, e: u + n.len });
      const on = swing(u);
      const legato = SUSTAINED.has(lead) ? 1.02 : 1.15;
      add("melody", lead, midi, on, (n.len - (on - u)) * legato, u === 0 ? 1 : n.len >= 2 ? 0.92 : 0.8);
    }
    u += n.len;
  }
  const clash = (midi, a, b) => sung.some((m) => m.t < b && m.e > a && rubs(m.midi, midi));

  // Pad: one close voicing, inside one octave so the chords move by step.
  const padFloor = 52 + (t.tonic % 5);
  for (const midi of stack(chord.upper, padFloor, Math.min(4, chord.upper.length)))
    if (!clash(midi, 0, U)) add("pad", t.pad, midi, 0, U, 0.8);

  // Arpeggio: the pattern leans on a different shape every other pass and breathes at random.
  const pat = form ? s.arp : c.sections.A.arp;
  const floor = ARP_FLOOR[t.arp] || 57;
  const pool = stack(chord.upper, floor, 6);
  const w = U / pat.length;
  const flip = pass % 3 === 2;
  if (kind !== "open")
    for (let k = 0; k < pat.length; k++) {
      if (pat[k] === "." || pat[k] === "-") continue;
      let len = 1;
      while (k + len < pat.length && pat[k + len] === ".") len++;
      if (k && rnd() < 0.1) continue;
      let step = +pat[k];
      if (flip) step = 4 - step;
      const a = k * w;
      // It rings on, so test a little past its written length.
      for (let tries = 0; tries < 3 && clash(pool[step], a, a + len * w + 1); tries++) step = (step + 1) % pool.length;
      add("arp", t.arp, pool[step], swing(a), len * w * 1.6, k === 0 ? 0.95 : k % 2 ? 0.62 : 0.78);
    }

  // Bass: written around E1-E2 plus harmonics, so small speakers still carry the line.
  const bp = kind === "form" ? s.bass : ["R", ...Array(U - 1).fill(".")];
  const root = above(chord.bass, 33);
  const fifth = chord.pcs.includes((chord.root + 7) % 12) ? (chord.root + 7) % 12 : (chord.root + 6) % 12;
  const third = chord.pcs[1] ?? fifth;
  if (kind !== "open")
    for (let k = 0; k < bp.length; k++) {
      const sym = bp[k];
      if (sym === "." || sym === "-") continue;
      let len = 1;
      while (k + len < bp.length && bp[k + len] === ".") len++;
      const midi =
        sym === "R" ? root : sym === "O" ? root + 12 : above(sym === "5" ? fifth : third, root);
      add("bass", t.bass, midi, swing(k), len * 0.95, k === 0 ? 1 : 0.8);
    }

  // Percussion: quiet, with the last bar of each four lightly filled.
  const dp = s.drums;
  if (form)
    for (let k = 0; k < dp.length; k++) {
      const sym = dp[k];
      if (sym === ".") continue;
      const v = k === 0 ? 1 : k % 2 ? 0.6 : 0.8;
      add("drums", `drum-${sym}`, 60, swing((k * U) / dp.length), 1, v);
    }

  // Counter-line: long guide tones that move as little as possible and stay clear of the tune.
  if (kind !== "open") {
    const prev = form && index > 0 ? c.order[index - 1] : null;
    const from = prev ? nearest(c.sections[prev[0]].chords[prev[1]].upper, 60) : 60;
    const guide = chord.upper.filter((pc) => pc !== chord.bass);
    const pick = [...stack(guide, 53, guide.length * 2)].sort((a, b) => Math.abs(a - from) - Math.abs(b - from));
    const m = pick.find((x) => !clash(x, 0, U) && !sung.some((n) => n.midi === x));
    const inst = form && pass % 2 && t.counter !== "cello" ? "cello" : t.counter;
    if (m !== undefined) add("counter", inst, m, 0, U * 0.98, 0.75);
  }
  return { chord, notes, home: kind === "home" };
}
