// Inequality Invasion — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result:
//   set the gate to x < 8 and release the wave -> each glimmer's number is tested
//   against the rule -> the ones let through reach the machine, which holds or
//   gives way by the situation's own arithmetic -> one that was turned away but
//   belonged goes back and crosses safely, so a rule that is too strict is seen
//   to be wrong as clearly as one that is too loose.
//   After a miss -> the student walks on (or opens the gate) and the garden asks
//   again with new numbers, so the idea has to be put right, not the number.

import { stepBody } from "../../runtime/physics.js";
import { IN, q } from "../../runtime/sim.js";
import { AT, FLOOR, LEVELS, machinesOf, renewRoom } from "./levels.js";
import {
  EDGE_LAST,
  exprAt,
  missorts,
  otherGraph,
  otherPostWorks,
  passesTest,
  ruleText,
  satisfies,
  slipOf,
  sortsRight,
  truth,
  valueAt,
  wantAt,
  waveFor,
} from "./math.js";

const SPEED = 3.4;
const SPACING = 190;
/** Ticks a glimmer spends on a machine; HALF: half the machine's width. */
export const TEST = 52;
export const HALF = 55;
const GIVE = 26; // the tick the machine starts to give way
const LET_GO = 44; // the tick a glimmer that is too much (or too little) leaves it
export const FALL = 46;
export const FLY = 40;
export const WAVE = 34;
/** Ticks of the show in one tick when the student hurries it: the same show, only sooner. */
export const HURRY = 4;

export function currentRoom(w) {
  const px = w.p.x + w.p.w / 2;
  let best = w.rooms[0];
  for (const r of w.rooms) if (px >= r.x0) best = r;
  return best;
}

export const MECHANIC = {
  story: "write-inequality",
  sign: "graph-inequality",
  sort: "graph-inequality",
  solve: "solve-inequality",
};
export const mechanicOf = (r) =>
  r.gates > 1
    ? "compound-inequality"
    : r.syms.includes("=")
      ? "choose-model"
      : r.posts > 1
        ? "move-the-gate"
        : MECHANIC[r.kind];

export const rulesText = (r) =>
  r.rules
    .filter(Boolean)
    .map((x) => ruleText(x, exprAt(r.ops, x.post)))
    .join(", ");

/** Does the machine agree to let this glimmer over? */
const holds = (r, i, v) => (r.keep ? truth(r, v) !== false : passesTest(r, i, v));

function route(r) {
  const out = [];
  r.rules.forEach((s, i) => out.push({ x: AT.posts[r.gates > 1 ? i : s.post], k: "gate", i }));
  r.ops.forEach((_, i) => out.push({ x: AT.ops[i], k: "op", i }));
  machinesOf(r).forEach((x, i) => out.push({ x: x - HALF, k: "test", i }));
  return out.sort((a, b) => a.x - b.x);
}

function stepOne(r, g, ev) {
  switch (g.state) {
    case "wait":
    case "path": {
      g.x = q(g.x + SPEED);
      if (g.state === "wait") {
        if (g.x < r.x0 + AT.start) return;
        g.state = "path";
      }
      for (let f = r.run.route[g.n]; f && g.x >= r.x0 + f.x; f = r.run.route[g.n]) {
        g.n++;
        if (f.k === "op") {
          g.ops++;
          ev.push({ type: "op", room: r.i, op: f.i, v: g.v });
        } else if (f.k === "gate") {
          const ok = satisfies(r.rules[f.i], valueAt(r.ops, g.v, g.ops));
          ev.push({ type: ok ? "pass" : "divert", room: r.i, gate: f.i, v: g.v });
          if (!ok) {
            g.state = "fall";
            g.by = f.i;
            g.t = 0;
            return;
          }
        } else {
          g.state = "test";
          g.m = f.i;
          g.t = 0;
          g.ok = holds(r, f.i, g.v) ? 1 : 0;
          g.x = r.x0 + f.x;
          ev.push({ type: "test", room: r.i, m: f.i, v: g.v, ok: !!g.ok });
          return;
        }
      }
      if (g.x >= r.x0 + AT.garden) {
        g.state = "garden";
        g.t = 0;
        ev.push({ type: "garden", room: r.i, v: g.v });
      }
      return;
    }
    case "test":
      g.t++;
      if (g.ok || g.t < GIVE) g.x = q(g.x + (HALF * 2) / TEST);
      if (g.ok && g.t >= TEST) g.state = "path";
      if (!g.ok && g.t >= LET_GO) {
        g.state = "fall";
        g.by = -1;
        g.t = 0;
        ev.push({ type: "giveWay", room: r.i, m: g.m, v: g.v });
      }
      return;
    case "fall":
      if (++g.t >= FALL) {
        g.state = "side";
        ev.push({ type: "side", room: r.i, v: g.v });
      }
      return;
    case "proof":
      g.t++;
      if (g.t === FLY) ev.push({ type: "test", room: r.i, m: g.m, v: g.v, ok: true });
      if (g.t === FLY + TEST) ev.push({ type: "proved", room: r.i, v: g.v });
      if (g.t >= FLY + TEST + WAVE + FLY) {
        g.state = "side";
        g.proved = 1;
      }
  }
}

/** Ticks a glimmer takes to find its place in the garden. */
export const SETTLE = 40;

const settled = (g) => g.state === "garden" || g.state === "side";

function stepRun(w, r, ev) {
  let busy = false;
  for (const g of r.run.glimmers) {
    if (g.state === "garden" && g.t < SETTLE) {
      g.t++;
      busy = true;
    }
    if (settled(g)) continue;
    busy = true;
    stepOne(r, g, ev);
  }
  if (busy) return;
  // One glimmer the gate turned away that would have been welcome shows it: the closest call.
  if (!r.run.proved) {
    r.run.proved = 1;
    let best = null;
    let gap = Infinity;
    for (const g of r.run.glimmers) {
      if (g.state !== "side" || g.by < 0 || truth(r, g.v) !== true) continue;
      const s = r.rules[g.by];
      const d = Math.abs(valueAt(r.ops, g.v, s.post || 0) - s.k);
      if (d < gap) {
        gap = d;
        best = g;
      }
    }
    if (best) {
      best.state = "proof";
      best.t = 0;
      best.ops = r.ops.length;
      best.m = Math.min(best.by, r.tests.length - 1);
      return;
    }
  }
  finish(w, r, ev);
}

/** What the student sees named after a right wave: how this right answer differs from another one. */
function praise(r) {
  if (r.keep) {
    const o = otherGraph(r, r.rules[0]);
    if (!o) return ["sortedSortOnly", {}];
    return [o.welcome ? "sortedSort" : "sortedSortMore", { v: o.v }];
  }
  if (r.gates > 1 && r.rules.some((x) => x.sym === "=")) return ["sortedMeetEq", {}];
  if (r.gates > 1 && r.syms.includes("=")) return ["sortedMeet", {}];
  if (r.gates > 1) return ["sortedTwin", {}];
  if (r.whole) return ["sortedWhole", {}];
  if (r.posts > 1) {
    const { post } = r.rules[0];
    if (!otherPostWorks(r, post)) return ["sortedOnePost", {}];
    return [post ? "sortedLate" : "sortedEarly", {}];
  }
  return ["sorted", {}];
}

/** First miss: how to check. Next misses: one glimmer to look back at, never the answer. */
function missKey(r) {
  const how = r.syms.includes("=")
    ? "Model"
    : r.kind === "sort"
      ? "Sort"
      : r.face === "graph"
        ? "Graph"
        : r.kind === "solve"
          ? "Solve"
          : "Story";
  return (r.runs > 1 ? "step" : "miss") + how;
}

function slipIn(r) {
  if (r.keep) return undefined;
  for (let i = 0; i < r.rules.length; i++) {
    const s = r.rules[i];
    const slip = slipOf(wantAt(r, i, s.post || 0), s);
    if (slip === "inequality-direction-flipped" && r.face === "graph")
      return "inequality-graph-direction";
    if (slip) return slip;
  }
  return undefined;
}

function finish(w, r, ev) {
  // What the gate did, not where the glimmer ended: one the bridge dropped was let through wrongly.
  const wrong = r.run.glimmers.filter((g) => missorts(r, r.rules, g.v));
  const ok = sortsRight(r, r.rules);
  let key;
  let vars;
  if (ok) [key, vars] = praise(r);
  else if (wrong.length) {
    key = missKey(r);
    vars = { v: (wrong.find((g) => g.proved) || wrong[0]).v, rules: rulesText(r) };
  } else {
    // Nobody got in and nobody near the rule should have: the garden is simply empty.
    key = "missNobody";
    vars = { rules: rulesText(r) };
  }
  ev.push({
    type: "outcome",
    ok,
    room: r.i,
    key,
    vars,
    mechanic: mechanicOf(r),
    misconception: ok ? undefined : slipIn(r),
    detail: { rules: r.rules.map((x) => ({ ...x })), wrong: wrong.map((g) => g.v), run: w.run },
  });
  r.last = r.run.glimmers;
  r.run = null;
  w.show = r.i;
  w.fast = 0;
  if (ok) {
    r.done = 1;
    r.doneAt = w.tick;
    w.solids[r.gate].open = 1;
    ev.push({ type: "solved", room: r.i });
  } else r.stale = 1;
}

/** A missed garden changes its numbers. `n`: how many misses it has had in all. */
function renew(w, r, n, ev) {
  if (r.done || r.run) return;
  ev.push({ type: "renew", room: r.i, gone: r.last });
  renewRoom(w, r.i, n);
}
function renewStale(w, ev) {
  for (const r of w.rooms) if (r.stale) renew(w, r, (r.n | 0) + 1, ev);
}

function step(w, mask, prevMask, ev) {
  const tap = mask & ~prevMask;
  const busy = w.rooms.some((r) => r.run);
  if (busy && tap & IN.ACT) w.fast = 1;
  if (busy)
    for (let n = w.fast ? HURRY : 1; n > 0; n--)
      for (const r of w.rooms) if (r.run) stepRun(w, r, ev);
  const p = w.p;
  // A step taken after the wave turns the page. A key still held from before does not:
  // the student sees what happened first, for as long as they like.
  if (tap & (IN.LEFT | IN.RIGHT) && !busy) renewStale(w, ev);
  if (mask & (IN.LEFT | IN.RIGHT) && !w.rooms[w.show]?.stale) w.show = -1;
  stepBody(p, w.solids, mask, prevMask, ev);
  if (p.x < 0) p.x = 0;
  if (p.x > w.w - p.w) p.x = w.w - p.w;
  for (const c of w.checkpoints)
    if (!c.hit && p.x + p.w / 2 > c.x) {
      c.hit = 1;
      ev.push({ type: "checkpoint", id: c.id });
    }
  const e = w.exit;
  if (!w.done && w.rooms.every((r) => r.done) && p.x + p.w > e.x && p.x < e.x + e.w) {
    w.done = 1;
    ev.push({ type: "complete" });
  }
}

function apply(w, a, ev) {
  const r = a.room !== undefined ? w.rooms[a.room] : null;
  switch (a.type) {
    case "rule": {
      const post = a.post | 0;
      if (r.run || r.done || r.stale || !r.syms.includes(a.sym)) return;
      if (!Number.isInteger(a.k) || a.k < 0 || a.k > r.dial || post >= r.posts) return;
      r.rules[a.gate] = { sym: a.sym, k: a.k, post };
      r.last = null;
      ev.push({ type: "ruleSet", room: r.i, gate: a.gate });
      return;
    }
    case "release": {
      if (r.run || r.done || r.stale || r.rules.some((x) => !x)) return;
      r.runs++;
      r.last = null;
      w.show = -1;
      w.fast = 0;
      const { id } = LEVELS[w.level];
      const wave = waveFor(r, r.rules, w.run * 31 + r.i * 7 + r.runs, EDGE_LAST.includes(id));
      r.run = {
        route: route(r),
        proved: 0,
        glimmers: wave.map((v, i) => ({
          v,
          x: r.x0 + AT.start - 20 - i * SPACING,
          n: 0,
          ops: 0,
          m: 0,
          ok: 1,
          by: -1,
          state: "wait",
          t: 0,
          seed: i,
          proved: 0,
        })),
      };
      ev.push({ type: "release", room: r.i });
      return;
    }
    case "renew":
      renew(w, r, a.n, ev);
      return;
    case "travel":
      renewStale(w, ev);
      w.p.x = a.x - w.p.w / 2;
      w.p.y = FLOOR - w.p.h;
      w.p.vx = w.p.vy = 0;
      w.show = -1;
      return;
  }
}

export const rules = { step, apply };
