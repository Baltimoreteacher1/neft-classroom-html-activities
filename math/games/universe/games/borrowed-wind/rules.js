// Borrowed Wind — the simulation rules. No DOM, deterministic (sim.js).
//
// The law: every square foot of sail lifts one link of chain. A sail rises until the chain
// in the air weighs what it lifts. `go` hands the whole setting over; from then on the run
// is a list of stages with fixed lengths, and `z` (links up) is all the picture needs.

import { IN } from "../../runtime/sim.js";
import { fieldsOf, freshAct, hasShape, isClimb } from "./acts.js";
import { diagnose } from "./diagnose.js";
import { ONE } from "./math.js";
import { lifts, sails } from "./shapes.js";

const T = (s) => Math.round(s * 60);
/** From the bird's feet to the bottom edge of the sail, in feet. */
export const RIG = 4.4;
/** Where the opening of a chimney starts, above the perch. */
export const MOUTH = 2;
/** The flight over the gap: ticks are counted, places are in units of a 540-high view. */
export const FLY = { len: 2300, last: 3000, pace: 4.6, top: 120, low: 384 };

/** Settings come from the page: keep only what an act can use. */
export function clean(act, set) {
  const out = {};
  for (const f of fieldsOf(act)) {
    const v = set?.[f.id];
    if (!Number.isInteger(v) || v < f.min || v > f.max) return null;
    out[f.id] = v;
  }
  out.lean = Number.isInteger(set.lean) ? Math.max(-60, Math.min(60, set.lean)) : 0;
  if (hasShape(act)) out.tri = set.tri ? 1 : 0;
  return out;
}

/** Does the sail pass an opening? Returns the way it goes and how far up the rock lets it. */
export function passage(act, set) {
  const s = sails(act, set)[0];
  const b = s.box;
  const wide = Math.round((b.x1 - b.x0) * 10);
  const tall = Math.round(b.y1 * 10);
  if (act.key === "trapRoutes") {
    const slot = set.q <= act.cap * 10;
    // The slot takes the edge and no more: with lift to spare the sail is pressed into it.
    // With the short edge at the bottom the sail is turned over first: it lifts the same.
    const nest = set.p <= act.cap * 10;
    return { way: slot || !nest ? 0 : 1, fits: slot || nest, cap: act.at / 3 - (slot || nest ? 0 : 0.25) };
  }
  // A flat roof over the perch: whatever is left over presses the sail against it.
  if (act.key === "poleRoof") return { way: 0, fits: tall <= act.tall * 10, cap: Math.max(0.3, act.at / 3 + act.tall - tall / 10) };
  if (!act.wide) return { way: 0, fits: true, cap: null };
  const [w, h] = [act.wide * 10, act.tall * 10];
  if (wide <= w) return { way: 0, fits: true, cap: null };
  // Under the shelf the roof stays where it is: a sail with lift to spare is pressed against it.
  if (tall <= h) return { way: 1, fits: true, cap: act.at / 3 + act.tall - tall / 10 };
  // Too wide for one and too tall for the other: it goes for the nearer miss and hits rock.
  const way = wide - w <= tall - h ? 0 : 1;
  const top = way ? act.at / 3 + RIG + act.tall : act.at / 3 + MOUTH;
  return { way, fits: false, cap: Math.max(0.3, top - RIG - tall / 10) };
}

/** Is a lift what a perch or a chain asks for? Exact, except for wheels ("about"). */
const meets = (lift, about, links) => (about ? Math.abs(lift / ONE - links) <= 1 : lift === ONE * links);

/** What the mathematics makes of a setting. */
export function judge(act, set) {
  const L = lifts(act, set);
  if (!isClimb(act)) {
    // The chain is hauled for the sail, or (the star) the sail is built for the chain.
    const n = set.n ?? act.at;
    const d = meets(L.whole, L.about, n) ? 0 : n * ONE > L.whole ? 1 : -1;
    return { ok: d === 0, sails: [{ n, lift: L.whole / ONE, d }] };
  }
  const go = passage(act, set);
  const lift = L.whole / ONE;
  // `cap` is in feet; the bird rises three links to a foot.
  const jam = go.cap !== null && lift > go.cap * 3 + 1e-9;
  const at = jam ? go.cap * 3 : lift;
  const one = meets(L.whole, L.about, act.at) && !jam;
  const stages = [{ at, ok: one, d: one ? 0 : Math.sign(at - act.at) || -1, want: act.at }];
  if (act.at2) {
    let next = L.then;
    let open = 0;
    if (L.parts) {
      open = meets(L.parts[0], 0, act.at2) ? 0 : meets(L.parts[1], 0, act.at2) ? 1 : 0;
      next = L.parts[open];
    }
    const two = meets(next, L.about, act.at2);
    stages.push({ at: next / ONE, ok: two, d: two ? 0 : Math.sign(next / ONE - act.at2), want: act.at2, open });
  }
  return { ok: stages.every((s) => s.ok), stages, way: go.way, jam: jam ? 1 : 0, fits: go.fits ? 1 : 0, lift };
}

/* ---------- a run, stage by stage: [name, ticks, from, to] ---------- */
const climbT = (d) => T(Math.max(0.7, Math.min(3, 0.8 + Math.abs(d) / 42)));
/** After a miss the picture waits: a student may read and look for as long as they like. */
const SULK = 1e6;
function script(act, res) {
  const out = [["fill", T(0.55), 0, 0]];
  const add = (...s) => out.push(s);
  if (res.sails) {
    const top = Math.max(...res.sails.map((s) => Math.min(s.n, s.lift)));
    add("rise", climbT(top), 0, 1);
    add("rock", T(0.75), 1, 1);
    if (res.ok) {
      add("judge", 1, 1, 1);
      add("free", T(0.8), 1, 1);
      add("fly", 1e6, 1, 1);
      add("land", T(1.7), 1, 1);
      if (act.key === "star") add("flock", T(7), 1, 1);
    } else if (res.sails.some((s) => s.d < 0)) {
      add("judge", 1, 1, 1);
      add("up", T(1.1), 1, 1);
      add("cloud", T(1.1), 1, 1);
      add("fall", T(1.5), 1, 1);
      add("drip", T(2.4), 1, 1);
      add("sulk", SULK, 1, 1);
    } else {
      add("judge", 1, 1, 1);
      add("sulk", SULK, 1, 1);
    }
    return out;
  }
  const [a, b] = res.stages;
  add("rise", climbT(a.at), 0, a.at);
  if (res.jam) add("bump", T(0.6), a.at, a.at);
  add("hang", T(0.6), a.at, a.at);
  if (b && a.ok) {
    add("gift", T(1.1), a.at, a.at);
    add("cord", 1e6, a.at, a.at);
    add("fold", T(0.6), a.at, a.at);
    add("move", climbT(b.at - a.at), a.at, b.at);
    add("hang", T(0.6), b.at, b.at);
  }
  add("judge", 1, (b && a.ok ? b : a).at, (b && a.ok ? b : a).at);
  const z = out.at(-1)[2];
  if (res.ok) {
    add("hop", T(0.7), z, z);
    add("cheer", T(2), z, z);
  } else add("sulk", SULK, z, z);
  return out;
}
export const stageOf = (r) => (r ? r.plan[r.k][0] : "");
/** Stages a press may cut short, and how long they last at least. */
const SKIP = { cheer: 30, sulk: 50, drip: 30, fly: 70, land: 40, flock: 300 };

/** How a rise eases: quick off the ground, slower as weight comes on, a small overshoot. */
export function settle(k) {
  if (k >= 1) return 1;
  const e = 1 - (1 - k) ** 2.6;
  return e + Math.sin(k * Math.PI) * 0.02 * k;
}
/** Links up right now, for sail `i` of a run. `f`: a fraction of the next tick. */
export function height(r, i = 0, f = 0) {
  if (!r) return 0;
  const [name, n, a, b] = r.plan[r.k];
  const k = Math.min(1, (r.s + f) / n);
  if (!r.res.sails) return a === b ? a : a + (b - a) * settle(k);
  const s = r.res.sails[i];
  const top = Math.min(s.n, s.lift);
  if (name === "fill" || (name === "sulk" && s.d < 0)) return 0;
  if (name === "rise") return top * settle(k);
  if (s.d >= 0) return top;
  if (name === "up") return top + 90 * k * k;
  if (name === "cloud") return top + 90;
  if (name === "fall") return (top + 90) * (1 - k) ** 1.6;
  if (name === "drip") return 0;
  return top;
}

/** Things to meet in the air. Nothing there can end a flight. */
function sky(w, act) {
  const len = act.key === "star" ? FLY.last : FLY.len;
  const out = [];
  let s = (w.rng ^ (w.i * 977 + w.level * 131)) >>> 0;
  const r = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  let y = 0.5;
  for (let x = 420, i = 0; x < len - 260; x += 118 + r() * 50, i++) {
    y = Math.max(0.05, Math.min(0.95, y + (r() - 0.5) * 0.85));
    const type = i % 6 === 3 ? "gull" : i % 7 === 5 ? "wash" : "plume";
    out.push({ type, x: Math.round(x), y: Math.round(FLY.top + y * (FLY.low - FLY.top)), hit: 0 });
  }
  return { len, items: out };
}

function start(w, act, set, res) {
  w.phase = "run";
  w.run = { plan: script(act, res), k: 0, s: 0, set, res, lean: set.lean, sway: 0, fly: null, got: 0, open: 1 };
}

function finish(w, events) {
  const { res, set } = w.run;
  const act = w.acts[w.i];
  if (res.ok && w.i === w.acts.length - 1) {
    // The last picture of a level stays up behind the card: the run is kept as it ended.
    w.phase = "over";
    events.push({ type: "complete" });
    return;
  }
  w.run = null;
  if (!res.ok) {
    w.misses++;
    w.tried = [...(w.tried || []), set].slice(-6);
    w.acts[w.i] = freshAct(w, act, [], w.tried);
    w.phase = "set";
    events.push({ type: "ready", missed: 1 });
    return;
  }
  w.misses = 0;
  w.tried = [];
  w.i++;
  // The pair has just parted: Bruma's own sail is one of the two they flew with.
  if (w.acts[w.i].key === "parted" && act.key === "linked") w.acts[w.i] = { key: "parted", p: act.p, q: act.q, h: act.h };
  w.phase = "set";
  events.push({ type: "ready", next: 1 }, { type: "checkpoint", id: `act${w.i}` });
}

function fly(w, r, mask, events) {
  const f = r.fly;
  const auto = r.auto ? f.items.find((q) => q.type === "plume" && !q.hit && q.x > f.x + 10) : null;
  let steer = (mask & (IN.RIGHT | IN.DOWN) ? 1 : 0) - (mask & (IN.LEFT | IN.UP) ? 1 : 0);
  if (auto) steer = auto.y > f.y + 8 ? 1 : auto.y < f.y - 8 ? -1 : 0;
  // Leaning forward dips and hurries, leaning back climbs and slows.
  f.vy += (steer * 3.1 + Math.sin(r.s / 34) * 0.35 - f.vy) * 0.075;
  f.vx += (FLY.pace + steer * 0.9 - f.vx) * 0.06;
  f.y = Math.max(FLY.top - 20, Math.min(FLY.low + 20, f.y + f.vy));
  f.x += f.vx;
  f.tilt = steer;
  for (const q of f.items)
    if (!q.hit && Math.abs(q.x - f.x) < 40 && Math.abs(q.y - f.y) < 50) {
      q.hit = r.s;
      if (q.type === "plume") r.got++;
      events.push({ type: q.type, n: r.got });
    }
  return f.x >= f.len;
}

export const rules = {
  step(w, mask, prev, events) {
    const r = w.run;
    if (!r || w.phase !== "run") return;
    const act = w.acts[w.i];
    const [name, n] = r.plan[r.k];
    if (r.s === 0) events.push({ type: "stage", name });
    r.s++;
    const press = mask & ~prev;
    const hit = press & (IN.JUMP | IN.ACT);
    const side = (mask & IN.RIGHT ? 1 : 0) - (mask & IN.LEFT ? 1 : 0);
    if (name === "fly") {
      const s = fly(w, r, mask, events);
      if (s) r.s = 1e6;
    } else {
      r.sway += (side - r.sway) * 0.05;
      // On the way up a sail may still be leant over: it climbs to the same link.
      if (act.key === "riseH" && r.s % 2 === 0 && side && !["hop", "cheer", "judge", "sulk"].includes(name)) r.lean = Math.max(-60, Math.min(60, r.lean + side));
    }
    if (name === "cord" && hit) r.s = 1e6;
    if (SKIP[name] && r.s > SKIP[name] && hit) r.s = 1e6;
    if (name === "judge") {
      const why = r.res.ok ? { key: `ok-${act.key}` } : diagnose(act, { ...r.set, lean: r.lean }, r.res);
      events.push({ type: "outcome", ok: r.res.ok, key: why.key, vars: why.vars || {}, misconception: why.tag, detail: { act: act.key, why: why.key } });
    }
    if (r.s < n) return;
    if (r.k === r.plan.length - 1) {
      r.s = Math.min(r.s, n);
      return finish(w, events);
    }
    r.k++;
    r.s = 0;
    const next = r.plan[r.k][0];
    if (next === "fold") r.open = 0;
    if (next === "fly") r.fly = { x: 0, y: 260, vx: 2, vy: 0, tilt: 0, ...sky(w, act) };
  },

  apply(w, a, events) {
    if (a.type === "go" && w.phase === "set") {
      const act = w.acts[w.i];
      const set = clean(act, a.set);
      if (!set) return;
      start(w, act, set, judge(act, set));
      if (a.auto) w.run.auto = 1;
      events.push({ type: "go" });
    } else if (a.type === "renumber") {
      // Whatever way a student comes back, numbers that were let go once are not asked again.
      w.rng = (w.rng + (a.salt || 1) * 7919) >>> 0;
      w.acts[w.i] = freshAct(w, w.acts[w.i], a.avoid, a.tried);
      w.phase = "set";
      w.run = null;
    }
  },
};
