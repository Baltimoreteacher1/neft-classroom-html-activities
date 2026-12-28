// Long Legs, Low Tide — the simulation rules. No DOM, deterministic (sim.js).
//
// One act: Wren walks to the bench, the student sets the creature's numbers, the creature
// stands up as well as it was measured, and Wren hauls the rope to walk it over the channel.
//
//   phase  walk    Wren on foot
//          stand   everything is let go: the creature gets up (or does not)
//          ride    Wren hauls; in the strides acts this is the test itself
//          won     over the channel, on to the next bench
//          over    a miss: the tide takes the cane, and new numbers come
//          end     the last scene of the last level

import { IN, q, rand } from "../../runtime/sim.js";
import { LEVELS, settled, sign } from "./acts.js";
import { judge, stop } from "./judge.js";
import { MICRO } from "./math.js";

export const REACH = 1.15; // metres between Wren and the bench
export const UP = 78; // ticks until a creature has shown whether it stands
export const DOWN = 150;
export const END = 390; // the last scene: six and a half seconds

/** Metres and sizes of one act's place. Nothing here is taken from an answer. */
export function place(a) {
  if (a.k === "strides") {
    const u = a.calf ? 0.1 : 1;
    const C = a.C / 1000;
    const leg = Math.max(1.7 * u, (1.28 * a.S) / 1000);
    return { C, D: 0, body: 1.5 * u, leg, x0: -3.5 * u, x1: C + (a.calf ? 0.4 : 2.7), bench: -2.1 * u, from: 0, to: C + 1.9 * u, high: leg + 2.15 * u, u };
  }
  if (a.k === "legs") {
    // In deep water the creature is raised in the water itself; the bench stays on the bank.
    if (a.depth) return { C: 8.4, D: a.depth / 100, body: 3.2, x0: -3.0, x1: 9.2, bench: -1.1, from: 3.0, to: 5.6, high: a.branch ? 2.9 : 4.9, u: 1 };
    const body = 1.5 + a.n * 0.17;
    const long = a.rack > 300;
    return { C: 3.4, D: long ? 0.8 : 0.6, body, x0: -body - 3.1, x1: 4.9, bench: -body - 1.15, from: -body / 2 - 0.5, to: 3.4 + body / 2 + 0.5, high: long ? 5.7 : 3.8, u: 1 };
  }
  if (a.k === "spine") return { C: 2.6, D: 0.35, body: 9, leg: 1.55, x0: -13.4, x1: 4.4, bench: -12, from: -5.6, to: 5.4, high: 4.6, u: 1 };
  const u = a.calf ? 0.1 : 1;
  const L = a.A || a.frames ? 2.4 : a.a / 1000 / u;
  const C = (L + 3.4) * u;
  return { C, D: 1.1 * u, body: Math.max(1.3, Math.min(2.3, L * 0.8)) * u, leg: 1.25 * u, L: L * u, x0: -4.7 * u, x1: C + 0.9 * u, bench: -3.5 * u, from: (0.35 + L / 2) * u, to: C - (0.35 + L / 2) * u, high: 3.1 * u, u };
}
/** The bed under a point, in metres (0 on the flat, negative in the channel). */
export function ground(g, x) {
  if (!g.D || x <= 0 || x >= g.C) return 0;
  const ramp = Math.min(g.C * 0.22, g.D * 0.9);
  const k = Math.min(1, Math.min(x, g.C - x) / ramp);
  return -g.D * k * k * (3 - 2 * k);
}

const blank = (a) => ({ n: a.n || 0, have: a.start ? [...a.start] : [], deals: [], card: null, rest: null, P: 0, T: 0, Q: 0, S: 0, e: 0, parts: [], f: null, c: null, K: null, way: "", x: null, p: null, A: null, a: 0, b: 0 });

export function setAct(w, i, fresh) {
  const spec = LEVELS[w.level][i];
  w.ai = i;
  let a = spec.first;
  if (fresh) {
    const old = w.old[i] || [];
    a = null;
    for (let k = 0; k < 400; k++) {
      a = spec.make(() => rand(w));
      if (!old.includes(sign(a)) && sign(a) !== sign(spec.first)) break;
    }
  }
  w.act = JSON.parse(JSON.stringify(a));
  w.set = blank(w.act);
  w.phase = "walk";
  w.t = 0;
  w.res = null;
  w.neck = 0;
  w.v = 0;
  w.pos = place(w.act).from;
  w.floats = hang(w, 3);
}
/** n glass floats, evenly along the way of the head. */
function hang(w, n) {
  const g = place(w.act);
  const h0 = headAt(w, g);
  const h1 = Math.min(h0 + g.to - g.from, g.x1 - 0.35 * g.u);
  return Array.from({ length: n }, (_, j) => ({ x: q(h0 + (h1 - h0) * (n < 2 ? 0.5 : 0.25 + (0.6 * j) / (n - 1))), y: (j * 7 + w.ai * 3) % 3, got: 0 }));
}

export function createWorld(level, seed) {
  const w = { level, rng: seed >>> 0, ai: 0, act: null, set: null, phase: "walk", t: 0, pos: 0, v: 0, neck: 0, res: null, misses: 0, all: 0, fresh: 0, old: {}, done: [], floats: [], got: 0, auto: null, p: { x: 0, y: 0, w: 0, h: 0, vx: 0, face: 1 } };
  setAct(w, 0, false);
  const g = place(w.act);
  w.p.x = q(g.x0 + 0.5 * g.u);
  return w;
}

/** Ten canes of one size are one of the next: a leg never takes more than nine. */
export const MOST = 9;
/** Would this deal end the work at the bench? The sled runs dry, or comes back wrong. */
export function dealBreaks(w, d) {
  const have = w.set.have[w.set.deals.length];
  return d.each * w.set.n > have || (d.load !== undefined && d.load !== d.each * w.set.n);
}

function deal(w, d, events) {
  const { act: a, set } = w;
  const i = set.deals.length;
  if (w.phase !== "walk" || i >= a.sizes.length || !set.n || d.each > MOST) return;
  const have = set.have[i];
  const breaks = dealBreaks(w, d);
  set.deals.push({ each: d.each, have, ...(d.load === undefined ? {} : { load: d.load }) });
  events.push({ type: "deal", i, each: d.each });
  if (breaks) return let_go(w, events);
  if (i + 1 < a.sizes.length) set.have[i + 1] = a.start[i + 1] + (have - d.each * set.n) * 10;
}

function let_go(w, events) {
  (w.old[w.ai] ||= []).push(sign(w.act));
  w.act = settled(w.act, w.set);
  w.res = judge(w.act, w.set);
  w.auto = null;
  w.phase = w.act.k === "strides" ? "ride" : "stand";
  w.t = 0;
  w.v = 0;
  // The first creature carries a glass float for every front leg the student gave it.
  if (w.act.k === "legs" && w.act.depth && !w.act.branch && w.res.ok) w.floats = hang(w, w.set.n);
  events.push({ type: "letgo" });
}

function settle(w, events) {
  const { res } = w;
  if (res.ok) {
    if (!w.done.includes(w.ai)) w.done.push(w.ai);
    w.misses = 0;
  } else {
    w.misses++;
    w.all++;
  }
  events.push({ type: "outcome", ok: res.ok, key: res.key, vars: res.vars, misconception: res.tag, detail: { act: sign(w.act), set: summary(w) } });
}
const summary = (w) => {
  const s = w.set;
  switch (w.act.k) {
    case "legs": return { legs: s.n, each: s.deals.map((d) => d.each), card: s.card, left: s.rest };
    case "strides": return { stride: w.act.S / 1000, tooth: s.e / 1000, pins: s.P / MICRO, teeth: s.T / MICRO, boards: s.Q / MICRO };
    case "spine": return { parts: w.act.parts, fetched: s.c, cable: s.K === null ? null : s.K / MICRO, way: s.way, cut: s.x === null ? null : s.x / MICRO };
    default: return { frame: s.f, patches: s.p, reed: s.A === null ? null : s.A / MICRO, sides: [s.a / MICRO, s.b / MICRO] };
  }
};

/** Metres of creature the rope moves in one tick, at most. */
export const pace = (a) => {
  const g = place(a);
  return (g.to - g.from) / (a.k === "strides" ? 400 : 330);
};

function step(w, mask, prev, events) {
  w.t++;
  const a = w.act;
  const g = place(a);
  const pressed = mask & ~prev;
  if (w.phase === "walk") return walk(w, mask, g);
  if (w.phase === "stand") {
    if (w.t === UP) {
      settle(w, events);
      w.phase = w.res.ok ? "won" : "over";
      w.t = 0;
    }
    return;
  }
  if (w.phase === "end") {
    if (w.t >= END) {
      w.phase = "gone";
      events.push({ type: "complete" });
    }
    return;
  }
  if (w.phase !== "ride" && w.phase !== "won") return;
  // The rope: hold to lower the drum into the ebb, let go and it lifts.
  const haul = mask & (IN.RIGHT | IN.ACT) || w.auto;
  const top = pace(a);
  w.v = q(w.v + Math.max(-top * 0.1, Math.min(top * 0.06, (haul ? top : 0) - w.v)));
  // The neck goes up for a float and comes down again.
  if (pressed & (IN.JUMP | IN.UP) && w.neck === 0) {
    w.neck = 44;
    events.push({ type: "stretch" });
  }
  if (w.neck > 0) w.neck--;
  const from = w.pos;
  let to = q(from + w.v);
  if (w.phase === "ride") {
    const s = stop(a, w.set);
    const end = q((s.at * a.S) / 1000);
    if (to >= end) {
      to = end;
      w.v = 0;
      w.phase = w.res.ok ? "won" : "over";
      w.t = 0;
      settle(w, events);
    }
  }
  w.pos = to;
  if (w.neck > 6 && w.neck < 40)
    for (const f of w.floats)
      if (!f.got && Math.abs(f.x - headAt(w, g)) < 0.42 * g.u * (a.k === "spine" ? 1.6 : 1)) {
        f.got = 1;
        w.got++;
        events.push({ type: "float", x: f.x });
      }
  if (w.phase === "won" && w.pos >= g.to) onward(w, events);
}
/** Where the head is along the way: just ahead of the body. */
export const headAt = (w, g) => w.pos + g.body * (w.act.k === "strides" ? 0.55 : 0.5) + 0.25 * g.u;

function walk(w, mask, g) {
  const p = w.p;
  let dir = (mask & IN.RIGHT ? 1 : 0) - (mask & IN.LEFT ? 1 : 0);
  if (w.auto !== null) {
    if (dir) w.auto = null;
    else if (Math.abs(w.auto - p.x) < 0.05 * g.u) w.auto = null;
    else dir = Math.sign(w.auto - p.x);
  }
  const top = 0.036 * g.u;
  p.vx = q(p.vx + Math.max(-top * 0.2, Math.min(top * 0.2, dir * top - p.vx)));
  if (dir) p.face = dir;
  p.x = q(Math.max(g.x0 + 0.3 * g.u, Math.min(g.bench + 0.25 * g.u, p.x + p.vx)));
}
export const atBench = (w) => w.phase === "walk" && Math.abs(w.p.x - place(w.act).bench) < REACH * place(w.act).u;

function onward(w, events) {
  if (w.ai + 1 >= LEVELS[w.level].length) {
    if (w.level === LEVELS.length - 1) {
      w.phase = "end";
      w.t = 0;
      events.push({ type: "ending" });
    } else {
      w.phase = "gone";
      events.push({ type: "complete" });
    }
    return;
  }
  setAct(w, w.ai + 1, w.fresh);
  w.misses = 0;
  arrive(w, 0.5);
  events.push({ type: "act", i: w.ai });
  events.push({ type: "checkpoint", id: `a${w.ai}` });
}
function arrive(w, x) {
  const g = place(w.act);
  w.p.x = q(g.x0 + x * g.u);
  w.p.vx = 0;
  w.p.face = 1;
  w.auto = null;
}

/** The values a commit needs, by act. Everything is whole numbers: cm, or millionths. */
function commit(w, v, events) {
  const { act: a, set } = w;
  if (w.phase !== "walk") return;
  if (a.k === "legs" && set.deals.length < a.sizes.length) return;
  for (const k of ["card", "rest", "P", "T", "Q", "S", "e", "parts", "f", "c", "K", "way", "x", "p", "A", "a", "b"]) if (v[k] !== undefined) set[k] = v[k];
  let_go(w, events);
}

function apply(w, a, events) {
  const { set } = w;
  switch (a.type) {
    case "legs":
      if (w.phase === "walk" && !w.act.n && !set.deals.length) set.n = a.n;
      break;
    case "deal":
      deal(w, a, events);
      break;
    case "gather":
      // The last deal comes back to its tray; before the first one, the number of legs is open again.
      if (w.phase !== "walk") break;
      if (set.deals.length) {
        set.deals.pop();
        for (let i = set.deals.length + 1; i < w.act.start.length; i++) set.have[i] = w.act.start[i];
      } else if (!w.act.n) set.n = 0;
      events.push({ type: "gather" });
      break;
    case "commit":
      commit(w, a.v, events);
      break;
    case "goto":
      if (w.phase === "walk") w.auto = place(w.act).bench;
      break;
    case "haul":
      // "Guide me there": the rope stays down by itself.
      if (w.phase === "ride" || w.phase === "won") w.auto = 1;
      break;
    case "travel":
      w.p.x = q(a.x);
      w.p.vx = 0;
      w.auto = null;
      break;
    case "known":
      w.old = a.old;
      break;
    case "again":
    case "renumber":
      // a.old: every set of numbers let go so far; a.salt never repeats (game.js keeps count).
      w.rng = (w.rng + 7919 * (a.salt || 1)) >>> 0;
      rand(w);
      w.fresh = 1;
      if (a.old) w.old = a.old;
      setAct(w, w.ai, true);
      if (a.type === "renumber") w.misses = 0;
      else w.misses = Math.max(1, w.misses);
      arrive(w, a.type === "again" ? 1.2 : 0.5);
      if (a.type === "again") events.push({ type: "new" });
      break;
  }
}

export const rules = { step, apply };
