// Power Plant — what happens when parts are set and the lever is pulled. No DOM.

import { IN } from "../../runtime/sim.js";
import { LEVELS, owed, redealTo, rings, setUp, TOWN } from "./levels.js";
import { face, kindOf, leftToRight, parseWhole, power, powersAsTimes, ringFits, run, runRow, wellFormed } from "./math.js";

/** Ticks: reading one operation, one part sliding into the beam, the flight to the town. */
export const READ = 34;
export const PART = 26;
export const FLY = 78;
const LINGER = 330;
const LAST = 300;

export const round = (w) => w.rounds[w.at];
/** What the machine will do with the parts as they stand. */
export function plan(w) {
  const k = round(w);
  if (k.k === "build") return runRow(w.row);
  if (k.k === "write") return runRow(Array(w.e).fill(w.b));
  return run(w.cells, w.ring);
}
/** The windows waiting for light: the town's own, or the ones the student opened. */
export const waiting = (w) => (round(w).k === "guess" ? w.n : round(w).t);

/** Why the lever will not move yet; "" when it will. A string key, never a verdict on the value. */
export function refuse(w) {
  const k = round(w);
  switch (k.k) {
    case "build":
      if (!w.row.length) return "badEmpty";
      if (k.way && new Set(w.row).size > 1) return "badMixed";
      if (k.way && w.used.some(([b, e]) => b === w.row[0] && e === w.row.length)) return "badUsed";
      return "";
    case "write":
      if (!w.b || !w.e) return "badPlate";
      return !k.row && w.e < 2 ? "badFree" : "";
    case "guess":
      return w.n ? "" : "badWindows";
    default:
      if (w.cells.includes(null)) return "badGap";
      if (!wellFormed(w.cells)) return "badOrder";
      return ringFits(w.cells, w.ring) ? "" : "badRing";
  }
}

function judge(w, res) {
  const k = round(w);
  const { light } = res;
  const want = waiting(w);
  const d = Math.abs(light - want);
  const vars = { l: light, d, n: want, more: "" };
  if (k.k === "guess") {
    if (w.n === res.v) return { ok: true, key: "okGuess", vars };
    const times = w.n === powersAsTimes(w.cells, w.ring);
    const left = !w.ring && w.cells.length > 1 && w.n === leftToRight(w.cells);
    // No number the machine made: it would be the answer.
    const more = times ? "whyTimes" : left ? "whyLeft" : w.ring && w.n === run(w.cells).v ? "whyRing" : "";
    return { ok: false, key: w.n > light ? "openDark" : "openFew", vars: { more }, tag: times ? "exponent-as-multiplication" : left ? "order-of-operations-left-to-right" : undefined };
  }
  if (res.v === k.t) return { ok: true, key: k.way ? "okWay" : "okLight", vars };
  if (res.err) return { ok: false, key: res.err, vars };
  let times = false;
  let left = false;
  if (k.k === "build") times = k.plate ? light === k.plate[0] * k.plate[1] : new Set(w.row).size === 1 && w.row[0] * w.row.length === k.t;
  else if (k.k === "write") {
    times = w.b * w.e === k.t;
    if (k.row && w.b === k.row.length && w.e === k.row[0]) vars.more = "whySwap";
  } else {
    left = !w.ring && leftToRight(w.cells) === k.t;
    times = !left && powersAsTimes(w.cells, w.ring) === k.t;
  }
  if (times) vars.more = "whyTimes";
  if (left) vars.more = k.k === "ring" ? "whyNoRing" : "whyLeft";
  return { ok: false, key: light < k.t ? "few" : "many", vars, tag: times ? "exponent-as-multiplication" : left ? "order-of-operations-left-to-right" : undefined };
}

/** Would the lever, pulled now, light the town as asked? */
export const passes = (w) => judge(w, plan(w)).ok;

/** Plain text of what was set, for the evidence log. */
export const written = (w) => {
  const k = round(w);
  if (k.k === "build") return w.row.join("x");
  if (k.k === "write") return `${w.b}^${w.e}`;
  if (k.k === "guess") return String(w.n);
  return w.cells.map((c, i) => `${w.ring?.[0] === i ? "(" : ""}${face(c)}${w.ring?.[1] === i ? ")" : ""}`).join(" ");
};

function settle(w, ev) {
  const res = plan(w);
  const j = judge(w, res);
  w.phase = "judged";
  w.t = 0;
  w.ok = j.ok ? 1 : 0;
  if (j.ok && w.owe > 1) j.key = "okOnce";
  else if (j.ok) {
    w.solved++;
    if (round(w).way) w.used.push([w.row[0], w.row.length]);
  } else w.misses++;
  ev.push({ type: "outcome", ok: j.ok, key: j.key, vars: j.vars, misconception: j.tag, detail: { answer: written(w), light: res.light, target: round(w).t } });
}

function next(w, ev) {
  if (w.owe > 1) {
    // The first of two: another rail for the same lantern.
    const want = [];
    want[w.at] = w.go[w.at] + 1;
    redealTo(w, want);
    w.owe = 1;
    ev.push({ type: "round", again: 1 });
  } else if (w.at + 1 < w.rounds.length) {
    w.at++;
    setUp(w);
    w.misses = w.go?.[w.at] | 0;
    w.owe = w.go ? owed(w) : 1;
    ev.push({ type: "round" }, { type: "checkpoint", id: `r${w.at}` });
  } else if (!w.over) {
    w.over = 1;
    ev.push({ type: "complete" });
  }
}

/** A miss has shown what it shows: the same idea comes back with other numbers. */
function again(w, ev) {
  if (w.phase !== "judged" || w.ok) return;
  const want = [];
  want[w.at] = (w.go?.[w.at] | 0) + 1;
  redealTo(w, want);
  ev.push({ type: "round", fresh: 1 });
}

export const holes = (w) => round(w).cells.flatMap((c, i) => (c === null ? [i] : []));
export const isOp = (k, i) => (k.k === "order" ? i % 2 === 1 : kindOf(k.sup[0]) === "o");
/** The parts on the shelf that fit gap i. */
export const partsFor = (k, i) => (k.k === "order" && i % 2 ? ["+", "−", "×", "÷"] : k.sup);
/**
 * Move one end of the ring to cell i. The other end gives way if nothing would be left to do
 * inside. A ring around the whole rail changes nothing, and is written as null.
 */
export function ringTo(w, end, i) {
  const last = w.cells.length - 1;
  const own = (c, j, close) => (round(w).k === "order" ? j % 2 === 0 : close ? kindOf(c) !== "o" : ["n", "p"].includes(kindOf(c)));
  const near = (list) => list.reduce((a, b) => (Math.abs(b - i) < Math.abs(a - i) ? b : a));
  const from = w.cells.flatMap((c, j) => (own(c, j, false) ? [j] : []));
  const to = w.cells.flatMap((c, j) => (own(c, j, true) ? [j] : []));
  const works = (a, b) => b > a && (round(w).k === "order" || ringFits(w.cells, [a, b]));
  let [a, b] = w.ring || [0, last];
  if (end === "open") {
    a = near(from.filter((j) => works(j, last)));
    if (!works(a, b)) b = to.find((j) => works(a, j));
  } else {
    b = near(to.filter((j) => works(0, j)));
    if (!works(a, b)) a = from.filter((j) => works(j, b)).at(-1);
  }
  return a === 0 && b === last ? null : [a, b];
}
const wrap = (i, n) => ((i % n) + n) % n;

function step(w, mask, prev, ev) {
  w.t++;
  if (w.phase === "run") {
    const i = w.marks.indexOf(w.t);
    if (i >= 0) ev.push({ type: "part", i, last: i === w.marks.length - 1 ? 1 : 0 });
    if (w.t >= w.end) settle(w, ev);
    return;
  }
  if (w.phase === "judged") {
    if (w.ok && w.t >= (w.at + 1 < w.rounds.length ? LINGER : LAST)) next(w, ev);
    return;
  }
  const keys = mask & (IN.LEFT | IN.RIGHT | IN.UP | IN.DOWN);
  w.hold = keys && keys === (prev & (IN.LEFT | IN.RIGHT | IN.UP | IN.DOWN)) ? w.hold + 1 : 0;
  if (!keys || (w.hold && (w.hold < 24 || w.hold % 5))) return;
  const dx = keys & IN.RIGHT ? 1 : keys & IN.LEFT ? -1 : 0;
  const dy = keys & IN.UP ? 1 : keys & IN.DOWN ? -1 : 0;
  const k = round(w);
  const first = !w.hold;
  if (k.k === "guess") return set(w, { type: "n", n: Math.max(0, Math.min(TOWN, w.n + dx + dy * 10)) }, ev);
  if (k.k === "write") {
    if (dx && first) w.sel = wrap(w.sel + dx, 2);
    else if (dy) set(w, w.sel ? { type: "be", b: w.b, e: Math.max(1, w.e + dy) } : { type: "be", b: Math.max(1, w.b + dy), e: w.e }, ev);
    return void (dx && first && ev.push({ type: "select" }));
  }
  if (!first) return;
  if (k.k === "build") {
    if (dy) {
      w.sel = wrap(w.sel - dy, k.sup.length);
      ev.push({ type: "select" });
    } else set(w, dx > 0 ? { type: "add", v: k.sup[w.sel] } : { type: "take", i: w.row.length - 1 }, ev);
  } else if (k.k === "ring") {
    const all = [null, ...rings(k.cells)];
    const at = all.findIndex((r) => String(r) === String(w.ring));
    set(w, { type: "ring", ring: all[wrap(at + (dx || dy), all.length)] }, ev);
  } else {
    const gaps = holes(w);
    if (dx) {
      w.sel = wrap(w.sel + dx, gaps.length);
      ev.push({ type: "select" });
    } else {
      const i = gaps[w.sel];
      const parts = partsFor(k, i);
      set(w, { type: "cell", i, v: parts[wrap(parts.indexOf(w.cells[i]) + dy, parts.length)] }, ev);
    }
  }
}

/** One part set, moved or taken away. Illegal requests do nothing. */
function set(w, a, ev) {
  const k = round(w);
  switch (a.type) {
    case "add":
      if (k.k !== "build" || !k.sup.includes(a.v)) return;
      if (w.row.length >= k.room) return void ev.push({ type: "full" });
      w.row.push(a.v);
      break;
    case "take":
      if (k.k !== "build" || !(a.i in w.row)) return;
      w.row.splice(a.i, 1);
      break;
    case "be":
      if (k.k !== "write") return;
      w.b = parseWhole(a.b, 0, 99);
      w.e = parseWhole(a.e, 0, 9);
      break;
    case "n":
      if (k.k !== "guess" || !(a.n >= 0 && a.n <= TOWN) || !Number.isInteger(a.n)) return;
      w.n = a.n;
      break;
    case "ring":
      if (k.k !== "ring" && k.k !== "order") return;
      if (a.ring && !(a.ring[0] >= 0 && a.ring[1] > a.ring[0] && a.ring[1] < w.cells.length)) return;
      if (a.ring && k.k === "ring" && !ringFits(w.cells, a.ring)) return;
      if (a.ring && k.k === "order" && (a.ring[0] % 2 || a.ring[1] % 2)) return;
      w.ring = a.ring ? [...a.ring] : null;
      break;
    case "cell": {
      if ((k.k !== "fill" && k.k !== "order") || k.cells[a.i] !== null) return;
      if (a.v !== null && !partsFor(k, a.i).includes(a.v)) return;
      const was = w.cells[a.i];
      // Two gaps of one kind trade parts; on an order every number stands on the rail once.
      let from = a.from ?? -1;
      if (from < 0 && k.k === "order" && a.v !== null && a.i % 2 === 0) from = w.cells.indexOf(a.v);
      if (from >= 0 && from !== a.i && k.cells[from] === null) w.cells[from] = was;
      w.cells[a.i] = a.v;
      break;
    }
    default:
      return;
  }
  ev.push({ type: "set", what: a.type, i: a.i ?? w.row.length - 1, v: a.v ?? null });
}

function apply(w, a, ev) {
  if (a.type === "next") {
    if (w.phase === "judged" && w.ok) next(w, ev);
  } else if (a.type === "fast") {
    if (w.phase === "run") w.t = Math.max(w.t, w.end - 30);
  } else if (a.type === "again") again(w, ev);
  else if (a.type === "redeal") {
    if (redealTo(w, a.go)) ev.push({ type: "round", fresh: 1 });
  } else if (w.phase !== "set") return;
  else if (a.type === "commit") {
    if (refuse(w)) return;
    const { steps, light } = plan(w);
    w.phase = "run";
    w.t = 0;
    w.light = light;
    let t = 0;
    w.marks = [];
    // A wrong guess gets no working: the steps and the beam counts would be the answer.
    w.hid = round(w).k === "guess" && !passes(w) ? 1 : 0;
    for (const s of w.hid ? [] : steps) {
      t += s.hot ? READ : 12;
      for (let i = 0; i < s.fresh; i++) {
        w.marks.push(t);
        t += PART;
      }
    }
    w.end = t + FLY;
    ev.push({ type: "lever" });
  } else set(w, a, ev);
}

export const mechanicOf = (k) => ({ build: "stand-prisms", write: "engrave-plate", fill: "place-parts", ring: "slide-ring", order: "write-rail", guess: "open-windows" })[k.k];
export const isLast = (w) => w.level === LEVELS.length - 1 && w.at === w.rounds.length - 1;
export { power };
export const rules = { step, apply };
