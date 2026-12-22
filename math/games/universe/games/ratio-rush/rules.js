// Ratio Rush — simulation rules. No DOM. Deterministic: everything lives in the
// world, and every position on a run is computed from elapsed ticks and the
// exact values (never accumulated).
//
// Player action -> mathematics -> state change -> visible result: the values a
// student writes at a signal become the run (gear, posted minutes, cells, cars,
// price, points, ratios). The run plays them out as they are; it is judged when
// it ends.

import { IN, q } from "../../runtime/sim.js";
import { ACTS } from "./acts.js";
import { poolFor, TICKS_PER_MIN } from "./levels.js";

const DRIVE_MAX = 3 / TICKS_PER_MIN; // miles per tick when driving by hand
const DRIVE_ACCEL = 0.0018;
const DRIVE_BRAKE = 0.0036;
const ZONE = 0.5; // miles either side of a signal where the train can use it
/** Ticks a run that is not a race takes, and how long its end is held. */
export const PLAY = 180;
export const HOLD = 150;
/** A miss is held longer: its message is read beside the numbers it speaks of. */
export const MISS_HOLD = 330;
const RACE_MAX = 6 * TICKS_PER_MIN;

export const stopAt = (w, id) => w.stops.find((s) => s.id === id);
export const nextStop = (w) => w.stops.find((s) => !s.done) || null;

export function standingAt(w) {
  const tr = w.train;
  if (tr.mode !== "drive" || Math.abs(tr.v) > 0.0004) return null;
  return w.stops.find((s) => !s.done && Math.abs(tr.x - s.x) < ZONE) || null;
}

/** Simulated minutes a run has reached after `elapsed` ticks: long runs are played faster. */
export const minutesAt = (run, elapsed) => (Math.min(elapsed, run.dur) * run.rate) / TICKS_PER_MIN;

function launch(w, s, v, ev) {
  const act = ACTS[s.kind];
  const minutes = act.minutes?.(s.form, v);
  const ticks = minutes === undefined ? PLAY : Math.ceil(minutes * TICKS_PER_MIN);
  const rate = minutes === undefined ? 1 : Math.max(1, ticks / RACE_MAX);
  s.tries++;
  s.last = null;
  w.lastStop = s.id;
  w.train.mode = "run";
  w.train.v = 0;
  w.train.x = s.x;
  w.run = { stop: s.id, kind: s.kind, t0: w.tick, v, form: s.form, n: s.n, dur: Math.ceil(ticks / rate), rate };
  ev.push({ type: "launch", stop: s.id, kind: s.kind, n: s.n });
}

function deal(w, s, n) {
  const pool = poolFor(w.seed, w.level, s.i);
  s.n = n;
  s.form = pool[n % pool.length];
}

function judge(w, ev) {
  const r = w.run;
  const s = stopAt(w, r.stop);
  const act = ACTS[s.kind];
  const out = act.judge(r.form, r.v);
  r.out = out.ok ? 1 : 0;
  s.last = { form: r.form, v: r.v, ok: out.ok };
  ev.push({
    type: "outcome",
    ...out,
    mechanic: act.mechanic,
    lesson: act.lesson,
    stop: s.id,
    detail: { form: r.form, values: r.v },
  });
  if (out.ok) {
    s.done = 1;
    ev.push({ type: "stopDone", stop: s.id });
  } else s.misses++;
}

function stepRun(w, ev) {
  const r = w.run;
  const el = w.tick - r.t0;
  if (r.out === undefined && el >= r.dur) judge(w, ev);
  if (el < r.dur + (r.out ? HOLD : MISS_HOLD)) return;
  const s = stopAt(w, r.stop);
  if (r.out) {
    w.train.mode = "depart";
  } else {
    w.train.mode = "drive";
    w.train.x = s.x;
    deal(w, s, r.n + 1);
    ev.push({ type: "newNumbers", stop: s.id, n: s.n });
  }
  w.run = null;
}

function stepDrive(w, mask, ev) {
  const tr = w.train;
  const dir = (mask & IN.RIGHT ? 1 : 0) - (mask & IN.LEFT ? 1 : 0);
  if (dir > 0) tr.v = Math.min(DRIVE_MAX, tr.v + DRIVE_ACCEL);
  else if (dir < 0) tr.v = tr.v > 0 ? Math.max(0, tr.v - DRIVE_BRAKE) : Math.max(-DRIVE_MAX / 2, tr.v - DRIVE_ACCEL);
  else tr.v *= 0.96;
  if (Math.abs(tr.v) < 0.0004) tr.v = 0;
  let x = tr.x + tr.v;
  if (x < 0 || x > w.len) {
    x = tr.x;
    tr.v = 0;
  }
  // A red signal halts the train at it.
  const s = nextStop(w);
  if (s && x > s.x && tr.x <= s.x + 1e-9) {
    x = s.x;
    if (tr.v > 0.008) ev.push({ type: "signal", stop: s.id });
    tr.v = 0;
  }
  tr.x = q(x);
  tr.v = q(tr.v);
  if (!w.done && !s && tr.x >= w.exit) {
    w.done = 1;
    ev.push({ type: "complete" });
  }
}

/** After a signal is cleared the train rolls through it by itself. */
function stepDepart(w) {
  const tr = w.train;
  const s = stopAt(w, w.lastStop);
  const end = s.x + s.span + 0.4;
  tr.x = q(Math.min(end, tr.x + DRIVE_MAX * 1.6));
  if (tr.x >= end) {
    tr.mode = "drive";
    tr.v = 0;
  }
}

function step(w, mask, _prevMask, ev) {
  const m = w.train.mode;
  if (m === "drive") stepDrive(w, mask, ev);
  else if (m === "run") stepRun(w, ev);
  else stepDepart(w);
}

function apply(w, a, ev) {
  const s = a.stop ? stopAt(w, a.stop) : null;
  switch (a.type) {
    case "answer": {
      if (!s || s.done || w.run) return;
      // The shifted reality keeps its one changed value for this one run.
      const v = s.shifted ? { ...a.values, [s.shifted.key]: s.shifted.value } : { ...a.values };
      const bad = ACTS[s.kind].refuse(s.form, v);
      if (bad) {
        ev.push({ type: "refuse", key: bad, stop: s.id });
        return;
      }
      s.shifted = null;
      launch(w, s, v, ev);
      break;
    }
    case "deal":
      // New numbers for a signal whose current ones have already been answered.
      if (s && !w.run && a.n > s.n) deal(w, s, a.n);
      break;
    case "travel":
      if (w.train.mode !== "drive") return;
      w.train.x = a.x;
      w.train.v = 0;
      break;
  }
}

// ---------- the Counterfactual Universe ----------
/** The one value a Reality Shift changes at the current signal. */
function applyChange(w, change) {
  w.reality = 1;
  const s = stopAt(w, change.stop);
  s.last = null;
  // A choice between two is never shifted: that would hand over both answers.
  const choice = ACTS[s.kind].fields(s.form).some((f) => f.key === change.variable && f.pick);
  s.shifted = choice ? null : { key: change.variable, value: change.to };
}

export function focusStop(w) {
  return standingAt(w) || (w.lastStop && stopAt(w, w.lastStop)) || nextStop(w) || w.stops.at(-1);
}

const show = (x) => (x === undefined ? undefined : typeof x === "string" ? x : `${x.d === 1 ? x.n : `${x.n}/${x.d}`}`);

/**
 * What the investigation view compares: the values of this reality, and whether
 * its run worked. Results appear only once it has been run.
 */
function measure(w) {
  const s = focusStop(w);
  const out = {};
  const v = s.last?.v || (w.run?.stop === s.id ? w.run.v : null);
  for (const f of ACTS[s.kind].fields(s.form)) out[f.key] = show(v?.[f.key] ?? (s.shifted?.key === f.key ? s.shifted.value : undefined));
  out.result = s.last ? (s.last.ok ? "worked" : "failed") : undefined;
  return out;
}

/** On a reality switch the train keeps its position only when both realities are driving. */
function carry(from, to) {
  if (from.train.mode === "drive" && to.train.mode === "drive") to.train.x = from.train.x;
}

export const rules = { step, apply, applyChange, measure, carry };
