// The Final Reality — simulation rules. No DOM. Deterministic.
//
// The student sets a machine and lets go. The rules judge it, keep the picture of what was
// tried (w.show) on screen for a moment, and on a miss deal that ring new numbers.

import { passesAll, ruleText, slipOf } from "../inequality-invasion/math.js";
import { ring } from "./levels.js";

export const current = (w) => w.stages[w.stage] || null;
/** The ring on screen: the one being shown, else the one to do. */
export const onStage = (w) => w.stages[w.show ? w.show.stage : Math.min(w.stage, w.stages.length - 1)];

/** Ticks a release stays on screen (60 a second). */
export const SHOW = { ok: 170, miss: 210, move: 40, tip: 100 };

export const num = (n) => `${n < 0 ? "−" : ""}${Math.abs(Math.round(n * 1000) / 1000)}`;

// The lock's equation (a·x + b = c) over one shared denominator d, so any division of both
// sides stays exact: 4x + 6 = 30 split by 4 is x + 3/2.
const gcd = (m, n) => (n ? gcd(n, m % n) : Math.abs(m));
const LIMIT = 9999;

function lowest(e) {
  const g = [e.a, e.b, e.c].reduce(gcd, e.d);
  const n = { a: e.a / g, b: e.b / g, c: e.c / g };
  return e.d === g ? n : { ...n, d: e.d / g };
}
const part = (n, d) => {
  const g = gcd(n, d);
  return d === g ? `${n / g}` : `${n / g}/${d / g}`;
};

/** The crate side of the balance, as written. */
export function leftText(e) {
  const d = e.d || 1;
  const a = part(e.a, d);
  const x = a === "1" ? "x" : a.includes("/") ? `(${a})x` : `${a}x`;
  const b = e.b ? ` ${e.b > 0 ? "+" : "−"} ${part(Math.abs(e.b), d)}` : "";
  return `${x}${b}`;
}
/** The whole equation. The right side is what the student did to it, never worked out. */
export const eqText = (s) => `${leftText(s.eq)} = ${s.rhs}`;

/** The conduit's target: k(x + c), and for Encore some loose pipes of x beside it. */
export const targetText = (s) => `${s.k}(x + ${s.c})${s.m ? ` + ${s.m === 1 ? "" : s.m}x` : ""}`;
export const targetAt = (s, x) => s.k * (x + s.c) + s.m * x;
/** Two values of x to run through both pipes, chosen to show a difference when there is one. */
export function probes(s, a, b) {
  const xs = [2, 5, 1, 3];
  const off = xs.filter((x) => targetAt(s, x) !== a * x + b);
  return [...off, ...xs.filter((x) => !off.includes(x))].slice(0, 2);
}

function step(w, _mask, _prev, ev) {
  const show = w.show;
  if (!show || ++show.t < show.len) return;
  w.show = null;
  ev.push({ type: "settled", stage: show.stage, ok: show.ok, move: show.move });
  if (show.move || !show.ok) return;
  if (w.stage >= w.stages.length) {
    w.done = 1;
    ev.push({ type: "complete" });
  } else ev.push({ type: "checkpoint", id: `ring${w.stage}` });
}

const outcome = (ev, o) => ev.push({ type: "outcome", ...o });

/** Judge one release: record it, show it, and either drop the ring or deal it anew. */
function judge(w, s, ok, action, ev, o) {
  w.show = { stage: s.i, t: 0, len: ok ? SHOW.ok : SHOW.miss, ok, action, was: s };
  outcome(ev, {
    ok,
    key: ok ? `${s.kind}Ok` : s.go ? `${s.kind}Step` : `${s.kind}No`,
    ...o,
    detail: action,
  });
  if (ok) {
    w.stages[s.i] = { ...s, done: 1 };
    w.show.was = w.stages[s.i];
    w.stage++;
    ev.push({ type: "ringDown", stage: s.i });
  } else w.stages[s.i] = ring(w.level, s.i, s.go + 1, w.salt);
}

const JUDGE = {
  structure(w, s, a, ev) {
    if (!(a.h > 0)) return ev.push({ type: "refuse", key: "needValue" });
    const ok = Math.abs(s.l * s.w * a.h - s.volume) < 1e-9;
    judge(w, s, ok, a, ev, {
      mechanic: "volume",
      lesson: "5-5",
      misconception:
        !ok && Math.abs(s.l + s.w + a.h - s.volume) < 1e-9
          ? "geom-volume-added-dimensions"
          : undefined,
    });
  },
  power(w, s, a, ev) {
    if (!(a.a > 0)) return ev.push({ type: "refuse", key: "needValue" });
    const ok = a.a === s.k + s.m && a.b === s.k * s.c;
    judge(w, s, ok, a, ev, {
      mechanic: "equivalent-expressions",
      lesson: "6-14",
      misconception: !ok && a.b === s.c ? "algebra-distributive-partial" : undefined,
    });
  },
  transport(w, s, a, ev) {
    if (!(a.r > 0 && a.T > 0)) return ev.push({ type: "refuse", key: "needValue" });
    const rate = s.d / s.t;
    const paced = Math.abs(a.r - rate) < 1e-9;
    const ok = paced && Math.abs(a.r * a.T - s.far) < 1e-9;
    judge(w, s, ok, a, ev, {
      mechanic: "unit-rate",
      lesson: "3-8",
      misconception: paced
        ? undefined
        : Math.abs(a.r - s.t / s.d) < 0.05
          ? "ratio-inverted"
          : a.r === s.d
            ? "rate-not-per-one"
            : undefined,
    });
  },
  barrier(w, s, a, ev) {
    const wrong = s.codes.filter((c) => passesAll(a.rules, c) !== passesAll(s.want, c));
    let slip;
    for (let i = 0; i < 2 && wrong.length && !slip; i++) {
      const mine = a.rules.find((r) => ">≥".includes(r.sym) === ">≥".includes(s.want[i].sym));
      slip = slipOf(s.want[i], mine || a.rules[i]);
    }
    judge(w, s, wrong.length === 0, a, ev, {
      mechanic: "compound-inequality",
      lesson: "8-7",
      misconception: slip,
    });
  },
  /** Say what one crate holds and pull the lock. */
  open(w, s, a, ev) {
    if (a.x === null || !Number.isFinite(a.x))
      return ev.push({ type: "refuse", key: "needValue" });
    judge(w, s, s.a * a.x + s.b === s.c, a, ev, {
      mechanic: "solve-equation",
      lesson: "8-3",
    });
  },
};

/**
 * Which pan sinks: 1 the right, -1 the left, 0 neither. `s` is the ring before the release.
 * A one-sided move makes that pan heavier or lighter by what it really does to its total.
 */
export function tiltOf(s, a) {
  if (a.type === "open") return Math.sign(s.c - (s.a * a.x + s.b));
  if (a.side === "both") return 0;
  const total = s.eq.c / (s.eq.d || 1);
  const after = a.op === "add" ? total + a.k : a.op === "sub" ? total - a.k : total / a.k;
  return Math.sign(after - total) * (a.side === "left" ? -1 : 1) || 0;
}

/** The crates on the left pan: whole ones, and the part of one left after a split. */
export function crates(eq) {
  const n = eq.a / (eq.d || 1);
  return { full: Math.floor(n), part: n - Math.floor(n) };
}

/** One move on the balance. On both sides it stays true; on one side the scale tips. */
function move(w, s, a, ev) {
  if (!(a.k > 0)) return ev.push({ type: "refuse", key: "needValue" });
  const meta = { mechanic: "solve-equation", lesson: "8-3", detail: a };
  if (a.side !== "both") {
    // Splitting by 1, or splitting nothing, changes no pan: it is not a tipped scale.
    if (!tiltOf(s, a)) return outcome(ev, { ok: false, key: "moveSame", vars: { eq: eqText(s) }, ...meta });
    w.show = { stage: s.i, t: 0, len: SHOW.tip, ok: false, move: true, action: a, was: s };
    outcome(ev, { ok: false, key: "moveBroke", vars: {}, ...meta });
    return;
  }
  const was = { d: 1, ...s.eq };
  const e = { ...was };
  if (a.op === "sub" || a.op === "add") {
    const by = (a.op === "sub" ? -a.k : a.k) * was.d;
    e.b += by;
    e.c += by;
  } else e.d *= a.k;
  const next = lowest(e);
  const d = next.d || 1;
  const rhs =
    a.op === "div"
      ? `${s.rhs.includes(" ") ? `(${s.rhs})` : s.rhs} ÷ ${a.k}`
      : `${s.rhs} ${a.op === "sub" ? "−" : "+"} ${a.k}`;
  if (rhs.length > 22 || [next.a, next.b, next.c, d].some((n) => Math.abs(n) > LIMIT))
    return ev.push({ type: "refuse", key: "panelFull" });
  // Closer to x alone: a smaller constant, or x's coefficient cut toward 1.
  const same = a.op === "div" && a.k === 1;
  const progress =
    !same && (a.op === "div" ? next.a >= d : Math.abs(next.b / d) < Math.abs(was.b / was.d));
  w.stages[s.i] = { ...s, eq: next, rhs };
  w.show = { stage: s.i, t: 0, len: SHOW.move, ok: true, move: true, action: a, was: w.stages[s.i] };
  outcome(ev, {
    ok: progress,
    key: progress ? "moveOk" : same ? "moveSame" : "moveAway",
    vars: { eq: eqText(w.stages[s.i]) },
    misconception: progress || same ? undefined : "equation-not-inverse-operation",
    ...meta,
  });
}

function apply(w, a, ev) {
  if (a.type === "redeal") {
    const s = w.stages[a.stage];
    if (!s || s.done || a.go <= s.go) return;
    w.stages[a.stage] = ring(w.level, a.stage, a.go, w.salt);
    if (w.show?.stage === a.stage) w.show = null;
    return;
  }
  // Rings fall in order, one release at a time.
  const s = current(w);
  if (w.show || !s || a.stage !== s.i) return ev.push({ type: "refuse", key: "notYet" });
  const kind = a.type === "move" || a.type === "open" ? "shutdown" : a.type;
  if (s.kind !== kind) return ev.push({ type: "refuse", key: "notYet" });
  if (a.type === "move") move(w, s, a, ev);
  else JUDGE[a.type](w, s, a, ev);
}

export const rules = { step, apply };
