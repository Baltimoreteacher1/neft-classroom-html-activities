// Expression Factory — simulation rules. No DOM. Deterministic.
//
// The lever is the one decision: what was stamped on the plates goes into the
// world, the crates ride the belt, and each arrives at the scale carrying what
// the student's line really gives. Right for every value of the letter, or not.

import { IN } from "../../runtime/sim.js";
import { makeOrder, platesOf } from "./levels.js";
import { agree, eqFrac, equivalent, evaluate, frac, fracText, parseExpr, readMachine, sameChain } from "./math.js";

/** Ticks: a crate's ride, the gap between crates, and the whole run. */
export const RIDE = 84;
export const GAP = 24;
export const runTicks = (w) => RIDE + GAP * (w.order.xs.length - 1) + 12;

const MECH = {
  words: "words-to-symbols",
  evaluate: "evaluate-expression",
  build: "write-expression",
  identify: "match-expression",
  match: "match-expression",
  twin: "equivalent-expressions",
  streamline: "simplify-expression",
};
export const mechanicOf = (o) => MECH[o.kind];

/**
 * Why the lever will not move yet, or null. Nothing here is a miss: a plate is
 * empty or cannot be read, so there is no mathematics to judge.
 */
export function refuse(o, v) {
  const plates = platesOf(o);
  for (let i = 0; i < plates.length; i++) {
    const p = plates[i];
    const text = String(v[i] ?? "").trim();
    if (p.type === "fixed") continue;
    if (!text) return { plate: i, key: "needAll" };
    if (p.type === "machine" && !readMachine(text, o.letter)) return { plate: i, key: "badMachine" };
    if (p.type === "number" && !/^\d{1,4}$/.test(text)) return { plate: i, key: "badNumber" };
    if (p.type === "expr") {
      const e = parseExpr(text, o.letter);
      if (!e) return { plate: i, key: "badExpr" };
      if (o.kind === "evaluate" && e.usesLetter) return { plate: i, key: "putNumber" };
      if (o.kind === "evaluate" && !e.ops) return { plate: i, key: "showSteps" };
      if (o.kind !== "evaluate" && !e.usesLetter) return { plate: i, key: "needLetter" };
    }
  }
  return null;
}

const num = (s) => () => frac(Number(s));
const weigh = (got, want) => {
  if (eqFrac(got, want)) return "ok";
  return got.n * want.d > want.n * got.d ? "heavy" : "light";
};

/** Which slip a wrong line shows, in the site's misconception vocabulary. */
function chainSlip(o, line) {
  const at = (l, x) => evaluate(l, x);
  const rev = line.slice().reverse();
  // Right growth, wrong start: multiplied the x but not the number inside.
  const grow = (l) => frac(at(l, 1).n * at(l, 0).d - at(l, 0).n * at(l, 1).d, at(l, 1).d * at(l, 0).d);
  if (/twin|streamline/.test(o.kind) && eqFrac(grow(line), grow(o.target)) && o.target.some((m) => m.op === "*"))
    return "algebra-distributive-partial";
  // The same machines in another order.
  if (line.length > 1 && equivalent(rev, o.target)) return "order-of-operations-left-to-right";
  if (line.length === 1 && line[0].op === "-x") return "op-reversed-subtraction";
  return undefined;
}

function textSlip(o, f) {
  const x = o.letter;
  const flipped = o.ans.match(/^(\S+) ([-/]) (\S+)$/);
  if (!flipped) return undefined;
  const [, a, op, b] = flipped;
  const other = parseExpr(`${b} ${op} ${a}`, x);
  if (other && agree(f.at, other.at)) return op === "-" ? "op-reversed-subtraction" : "op-reversed-division";
  return undefined;
}

/** Everything the run will show, worked out the moment the lever moves. */
export function judge(o, v) {
  const plates = platesOf(o);
  const line = [];
  plates.forEach((p, i) => {
    if (p.type === "machine") line.push(readMachine(v[i], o.letter));
    if (p.type === "fixed") line.push(o.target[p.slot]);
  });
  const row = (x, got, want) => ({ x, got: fracText(got), want: fracText(want), weight: weigh(got, want) });

  if (o.kind === "evaluate") {
    const sub = parseExpr(v[0], o.letter);
    const said = sub.at(0);
    const value = num(v[1])();
    const want = frac(o.value);
    // The number goes in where the letter was: the same numbers, the same value.
    const kept = o.parts.every((n) => sub.numbers.includes(n));
    const subOk = kept && !!said && eqFrac(said, want);
    const ok = subOk && eqFrac(value, want);
    const added = eqFrac(value, frac(o.slip * 1)) || (said && eqFrac(said, frac(o.slip * 1)));
    const shown = weigh(value, want);
    return {
      ok,
      line,
      subOk,
      // A right value from the wrong substitution still does not pass.
      rows: [{ ...row(o.n, value, want), weight: ok ? "ok" : shown === "ok" ? "work" : shown }],
      slip: !ok && added && Number.isInteger(o.slip) ? "order-of-operations-left-to-right" : undefined,
    };
  }

  if (o.kind === "words" || o.kind === "identify") {
    const i = plates.findIndex((p) => p.type === "expr");
    const f = parseExpr(v[i], o.letter);
    const g = o.kind === "words" ? parseExpr(o.ans, o.letter).at : (x) => evaluate(o.target, x);
    const ok = agree(f.at, g);
    const xs = o.xs.slice();
    const same = (x) => {
      const a = f.at(x);
      return !!a && eqFrac(a, g(x));
    };
    // A wrong line always meets a crate that shows it.
    if (!ok && xs.every(same)) xs[xs.length - 1] = [2, 3, 5, 7, 11, 13, 17, 19, 23].find((x) => !same(x)) ?? xs.at(-1);
    const rows = xs.map((x) => {
      const got = f.at(x);
      return got ? row(x, got, g(x)) : { x, got: "?", want: fracText(g(x)), weight: "light" };
    });
    return { ok, line, rows, slip: ok ? undefined : o.kind === "words" ? textSlip(o, f) : undefined };
  }

  const xs = o.xs.slice();
  const same = (x) => eqFrac(evaluate(line, x), evaluate(o.target, x));
  const alike = equivalent(line, o.target);
  if (!alike && xs.every(same)) xs[xs.length - 1] = [2, 3, 5, 7, 11, 13].find((x) => !same(x)) ?? xs.at(-1);
  const copy = o.kind === "twin" && sameChain(line, o.target);
  const ok = alike && !copy;
  return {
    ok,
    copy,
    line,
    rows: xs.map((x) => row(x, evaluate(line, x), evaluate(o.target, x))),
    slip: ok || copy ? undefined : chainSlip(o, line),
  };
}

function step(w, mask, prev, ev) {
  const pressed = mask & ~prev;
  if (pressed & (IN.LEFT | IN.RIGHT)) ev.push({ type: "nudge", d: pressed & IN.LEFT ? -1 : 1 });
  if (w.phase !== "run") return;
  w.t++;
  const n = w.order.xs.length;
  const stations = w.line.length;
  for (let c = 0; c < n; c++)
    for (let k = 0; k < Math.max(1, stations); k++)
      if (w.t === c * GAP + Math.round((RIDE * 0.8 * (k + 1)) / (Math.max(1, stations) + 1))) ev.push({ type: "stamp", k, c });
  if (w.t < runTicks(w)) return;
  w.phase = "judged";
  ev.push({
    type: "outcome",
    ok: w.ok,
    key: w.ok ? "okRun" : w.copy ? "sameLine" : "missRun",
    mechanic: mechanicOf(w.order),
    lesson: w.lesson,
    misconception: w.slip || undefined,
    detail: { plates: w.text, order: w.order.key },
  });
}

/** Turn to order `at` with the numbers of `deal`. */
function load(w, at, deal) {
  w.at = at;
  w.order = makeOrder(w.level, at, w.seed, deal);
  w.phase = "set";
  w.t = 0;
  w.ok = false;
  w.copy = false;
  w.slip = "";
  w.text = [];
  w.line = [];
  w.rows = [];
}

function apply(w, a, ev) {
  switch (a.type) {
    case "commit": {
      if (w.phase !== "set" || refuse(w.order, a.v)) return;
      const r = judge(w.order, a.v);
      Object.assign(w, { phase: "run", t: 0, ok: r.ok, copy: !!r.copy, slip: r.slip || "", line: r.line, rows: r.rows });
      w.text = platesOf(w.order).map((p, i) => (p.type === "fixed" ? "" : String(a.v[i]).trim()));
      ev.push({ type: "lever" });
      return;
    }
    case "next": {
      if (w.phase !== "judged") return;
      if (!w.ok) {
        w.miss++;
        load(w, w.at, a.deal);
      } else if (w.at + 1 < w.total) {
        w.miss = 0;
        load(w, w.at + 1, a.deal);
        ev.push({ type: "checkpoint", id: `o${w.at}` });
      } else {
        w.phase = "done";
        ev.push({ type: "complete" });
      }
      return;
    }
    case "redeal":
      if (w.phase === "set") load(w, w.at, a.deal);
      return;
    case "resume":
      load(w, Math.max(0, Math.min(w.total - 1, a.at)), a.deal);
      return;
  }
}

export const rules = { step, apply };
