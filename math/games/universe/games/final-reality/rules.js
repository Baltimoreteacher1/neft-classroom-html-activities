// The Final Reality — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result:
//   at the barrier console set x ≥ 7 and x < 12 -> the Engine tests its seven
//   access codes against both dials -> exactly 7, 8 and 11.5 pass -> the barrier
//   ring collapses; any other setting lets a wrong code through and the ring
//   holds. The other rings work the same way with the year's other systems.
//   The mathematics is shared with the other Math Universe games (inequality
//   rules from Inequality Invasion, expression lines from Expression Factory).

import { stepBody } from "../../runtime/physics.js";
import { q } from "../../runtime/sim.js";
import { equivalent } from "../expression-factory/math.js";
import { passesAll, ruleText, slipOf } from "../inequality-invasion/math.js";
import { FLOOR } from "./levels.js";

export const current = (w) => w.stages[w.stage] || null;

// The shutdown equation (a·x + b = c) over one shared denominator d, so any
// division of both sides stays exact: 4x + 6 = 30 divided by 4 is x + 3/2 = 15/2.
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

export function eqText(e) {
  const d = e.d || 1;
  const a = part(e.a, d);
  const x = a === "1" ? "x" : a.includes("/") ? `(${a})x` : `${a}x`;
  const b = e.b ? ` ${e.b > 0 ? "+" : "−"} ${part(Math.abs(e.b), d)}` : "";
  return `${x}${b} = ${part(e.c, d).replace("-", "−")}`;
}

function outcome(ev, o) {
  ev.push({ type: "outcome", ...o });
}

function solveStage(w, s, ev) {
  s.done = 1;
  w.stage++;
  ev.push({ type: "ringDown", stage: s.i });
  // Each ring that falls makes the Engine's pulses slower: calmer as it unravels.
  w.pulse.period = 360 + w.stage * 90;
  if (!current(w) && !w.done) {
    w.done = 1;
    w.pulse.period = 0;
    ev.push({ type: "complete" });
  }
}

function step(w, mask, prevMask, ev) {
  const p = w.p;
  // Floor pulses: a glow at the Engine's base 70 ticks before, then a wave out to both walls.
  const P = w.pulse;
  if (P.period) {
    P.t = (P.t + 1) % P.period;
    if (P.t === P.period - 70) ev.push({ type: "pulseWarn" });
    if (P.t === 0) {
      P.x = 0;
      ev.push({ type: "pulse" });
    }
    if (P.x >= 0) {
      P.x = q(P.x + 4.2);
      if (P.x > 760) P.x = -1;
      else {
        const cx = p.x + p.w / 2;
        if (w.stun === 0 && p.y + p.h > FLOOR - 24 && Math.abs(Math.abs(cx - 720) - P.x) < 16) {
          w.stun = 28;
          p.vx = cx < 720 ? -5 : 5;
          p.vy = -6;
          ev.push({ type: "bump" });
        }
      }
    }
  }
  let m = mask;
  if (w.stun > 0) {
    w.stun--;
    m = 0;
  }
  stepBody(p, w.solids, m, w.stun > 0 ? 0 : prevMask, ev);
}

function apply(w, a, ev) {
  if (a.type === "travel") {
    w.p.x = a.x - w.p.w / 2;
    w.p.y = (a.y ?? FLOOR) - w.p.h;
    w.p.vx = w.p.vy = 0;
    return;
  }
  // Rings fall in order: a console for a later ring is not live yet.
  const s = current(w);
  if (!s || a.stage !== s.i) {
    ev.push({ type: "refuse", key: "notYet" });
    return;
  }
  switch (a.type) {
    case "structure": {
      s.tries++;
      const ok = s.l * s.w * a.h === s.volume;
      const low = s.l * s.w * a.h < s.volume;
      outcome(ev, {
        ok,
        key: ok
          ? "structureOk"
          : s.tries > 1
            ? low
              ? "structureLowStep"
              : "structureHighStep"
            : low
              ? "structureLow"
              : "structureHigh",
        vars: { h: a.h, l: s.l, w: s.w, need: s.volume },
        mechanic: "volume",
        lesson: "5-5",
        misconception:
          !ok && s.l + s.w + a.h === s.volume ? "geom-volume-added-dimensions" : undefined,
        detail: { h: a.h },
      });
      if (ok) solveStage(w, s, ev);
      return;
    }
    case "power": {
      s.tries++;
      const target = [
        { op: "+", k: s.c },
        { op: "*", k: s.k },
      ];
      const mine = [
        { op: "*", k: a.a },
        { op: "+", k: a.b },
      ];
      const ok = equivalent(target, mine);
      outcome(ev, {
        ok,
        key: ok ? "powerOk" : "powerNo",
        vars: { a: a.a, b: a.b, k: s.k, c: s.c },
        mechanic: "equivalent-expressions",
        lesson: "6-14",
        misconception:
          !ok && a.a === s.k && a.b === s.c ? "algebra-distributive-partial" : undefined,
        detail: { a: a.a, b: a.b },
      });
      if (ok) solveStage(w, s, ev);
      return;
    }
    case "transport": {
      s.tries++;
      const rate = a.n / a.d;
      const ok = Math.abs(rate - s.d / s.t) < 1e-9;
      outcome(ev, {
        ok,
        key: ok ? "transportOk" : rate > s.d / s.t ? "transportFast" : "transportSlow",
        vars: { rate: a.d === 1 ? a.n : `${a.n}/${a.d}`, d: s.d, t: s.t },
        mechanic: "unit-rate",
        lesson: "3-8",
        misconception: ok
          ? undefined
          : Math.abs(rate - s.t / s.d) < 1e-9
            ? "ratio-inverted"
            : rate === s.d
              ? "rate-not-per-one"
              : undefined,
        detail: { n: a.n, d: a.d },
      });
      if (ok) solveStage(w, s, ev);
      return;
    }
    case "barrier": {
      s.tries++;
      const wrong = s.codes.filter((c) => passesAll(a.rules, c) !== passesAll(s.want, c));
      const ok = wrong.length === 0;
      let misconception;
      for (let i = 0; i < s.want.length && !ok && !misconception; i++)
        misconception = slipOf(s.want[i], a.rules[i]);
      outcome(ev, {
        ok,
        key: ok ? "barrierOk" : s.tries > 1 ? "barrierStep" : "barrierNo",
        vars: ok ? {} : { v: wrong[0], rules: a.rules.map((r) => ruleText(r)).join(", ") },
        mechanic: "compound-inequality",
        lesson: "8-7",
        misconception,
        detail: { rules: a.rules },
      });
      if (ok) solveStage(w, s, ev);
      return;
    }
    case "move": {
      // One move on the shutdown equation a·x + b = c. "both" keeps it true; "left" alone does not.
      s.tries++;
      const was = { d: 1, ...s.eq };
      if (a.side !== "both") {
        // A one-sided move breaks the equation: the Engine leaves the panel where it was.
        outcome(ev, {
          ok: false,
          key: "moveBroke",
          vars: {},
          mechanic: "solve-equation",
          lesson: "8-3",
          detail: { op: a.op, k: a.k, side: a.side },
        });
        return;
      }
      const e = { ...was };
      if (a.op === "sub" || a.op === "add") {
        const by = (a.op === "sub" ? -a.k : a.k) * was.d;
        e.b += by;
        e.c += by;
      } else if (a.op === "mul") {
        e.a *= a.k;
        e.b *= a.k;
        e.c *= a.k;
      } else e.d *= a.k;
      const next = lowest(e);
      const d = next.d || 1;
      if ([next.a, next.b, next.c, d].some((n) => Math.abs(n) > LIMIT)) {
        ev.push({ type: "refuse", key: "panelFull" });
        return;
      }
      const same = eqText(next) === eqText(was);
      // Closer to x alone: a smaller constant, x's coefficient cut toward 1, or fractions cleared.
      const progress =
        !same &&
        (a.op === "div"
          ? next.a >= d
          : a.op === "mul"
            ? d < was.d
            : Math.abs(next.b / d) < Math.abs(was.b / was.d));
      s.eq = next;
      outcome(ev, {
        ok: progress,
        key: progress ? "moveOk" : same ? "moveSame" : "moveAway",
        vars: { eq: eqText(next) },
        mechanic: "solve-equation",
        lesson: "8-3",
        misconception: progress || same ? undefined : "equation-not-inverse-operation",
        detail: { op: a.op, k: a.k, side: a.side },
      });
      if (next.a === d && next.b === 0) solveStage(w, s, ev);
      return;
    }
  }
}

export const rules = { step, apply };
