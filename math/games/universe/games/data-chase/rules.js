// The Data Chase — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result:
//   ask a question only one person can answer -> one value, no variability
//   -> one source appears, and once it has answered, the notebook holds one dot.
//   publish "typical commute: mean 26.4" with a 95-minute outlier in the data
//   -> the fact-checker counts who is below that number -> 8 of 9 are: the
//   headline misleads, and the median would not have.

import { stepBody } from "../../runtime/physics.js";
import { q } from "../../runtime/sim.js";
import { BOX_MAX, dataFor, FLOOR, QUESTIONS } from "./levels.js";
import {
  countBelow,
  fiveNumbers,
  histogram,
  iqr,
  mean,
  median,
  near,
  num,
  range,
  tallest,
} from "./math.js";

const REACH = 50;

export const sourceX = (s, tick) => s.x + Math.round(Math.sin((tick + s.phase) / 90) * 28);

/** A desk is open once every desk before it is done (and its data is in). */
export function deskOpen(w, d) {
  if (d.done) return false;
  for (const e of w.desks) {
    if (e.id === d.id) break;
    if (!e.done) return false;
  }
  if (d.kind === "question" || d.kind === "mean") return true;
  return w.sources.length > 0 && w.sources.every((s) => s.got);
}

function step(w, mask, prevMask, ev) {
  stepBody(w.p, w.solids, mask, prevMask, ev);
  const p = w.p;
  if (p.x < 0) p.x = 0;
  if (p.x > w.w - p.w) p.x = w.w - p.w;
  if (!w.done && w.desks.every((d) => d.done)) {
    w.done = 1;
    ev.push({ type: "complete" });
  }
}

function outcome(ev, o) {
  ev.push({ type: "outcome", ...o });
}

const FIVE = ["min", "q1", "median", "q3", "max"];
const inRange = (x, lo, hi) => typeof x === "number" && x >= lo && x <= hi;

/** Can this be published at all? null, or why not (never a miss). */
export function refusal(w, d, a) {
  switch (a.type) {
    case "histogram": {
      const data = dataFor(w, d);
      const bins = histogram(data, a.width);
      const counts =
        a.counts.length === bins.length &&
        a.counts.every((c) => Number.isInteger(c) && inRange(c, 0, data.length));
      return counts && inRange(a.peak, 0, 100) ? null : "needCounts";
    }
    case "headline":
      if (a.measure !== "mean" && a.measure !== "median") return "needMeasure";
      return inRange(a.value, 0, 100) ? null : "needHeadline";
    case "mean":
      return inRange(a.value, 0.01, 60) ? null : "needMean";
    case "boxplot": {
      const five = FIVE.map((k) => a.five[k]);
      if (!five.every((x) => inRange(x, 0, BOX_MAX))) return "needFive";
      return five.every((x, i) => !i || five[i - 1] <= x) ? null : "needOrder";
    }
    case "compare":
      if (!inRange(a.iqr.north, 0, BOX_MAX) || !inRange(a.iqr.south, 0, BOX_MAX)) return "needIqr";
      return a.pick === "north" || a.pick === "south" ? null : "needPick";
  }
  return null;
}

/**
 * File a desk's result. A miss leaves help on the desk: the method first, then
 * one concrete step ([method, step], each [key, vars]).
 */
function settle(d, ev, o, help) {
  if (o.ok) {
    d.done = 1;
    d.hint = null;
  } else {
    d.tries++;
    const [key, vars] = help[d.tries > 1 ? 1 : 0];
    d.hint = { key, vars: vars || {} };
  }
  outcome(ev, o);
}

const meanHelp = (n) => [["hintMean"], ["hintMeanStep", { n }]];

function apply(w, a, ev) {
  const d = a.desk !== undefined ? w.desks[a.desk] : null;
  // A desk works only when it is open: earlier desks done and its data collected.
  if (d && !deskOpen(w, d)) {
    ev.push({ type: "refuse", key: "deskLocked" });
    return;
  }
  const no = d && refusal(w, d, a);
  if (no) {
    ev.push({ type: "refuse", key: no });
    return;
  }
  switch (a.type) {
    case "ask": {
      const s = w.sources.find((x) => x.id === a.source);
      if (!s || s.got) return;
      s.got = 1;
      w.notebook.push({ v: s.v, who: s.who, ...(s.show ? { show: s.show } : {}) });
      ev.push({ type: "ask", v: s.v });
      if (!w.sources.every((x) => x.got)) return;
      if (w.level === 0 && !w.desks[0].done) {
        // Everyone the question reaches has answered, and it is one dot.
        outcome(ev, {
          ok: false,
          key: `lonely_${w.question}`,
          vars: {},
          mechanic: "statistical-question",
          lesson: "2-1",
          misconception: "stat-question-no-variability",
          detail: { question: w.question },
        });
      } else ev.push({ type: "allData" });
      return;
    }
    case "question": {
      const qn = QUESTIONS.find((x) => x.id === a.q);
      if (!qn) return;
      w.question = a.q;
      w.notebook = [];
      // A question with one answer is not marked wrong here: the student asks it and finds one dot.
      w.sources = qn.statistical ? w.trail.map((s) => ({ ...s })) : [{ ...w.lonely[a.q] }];
      if (qn.statistical) {
        d.done = 1;
        outcome(ev, {
          ok: true,
          key: "questionOk",
          vars: {},
          mechanic: "statistical-question",
          lesson: "2-1",
          detail: { question: a.q },
        });
      }
      ev.push({ type: "trail", n: w.sources.length });
      return;
    }
    case "histogram": {
      const data = dataFor(w, d);
      const bins = histogram(data, a.width);
      const bad = bins.findIndex((b, i) => b.n !== a.counts[i]);
      const top = tallest(bins);
      const peak = top.some((b) => b.from === a.peak);
      // Counting an edge value (20) in the bar that ends there, not the one that starts there.
      const wrongEdge = bins.every(
        (b, i) => a.counts[i] === data.filter((v) => v > b.from && v <= b.to).length,
      );
      d.answer = { width: a.width, counts: a.counts, peak: a.peak };
      settle(
        d,
        ev,
        {
          ok: bad < 0 && peak,
          key: bad >= 0 ? "histNo" : peak ? "histOk" : "histPeakNo",
          vars: {},
          mechanic: "histogram",
          lesson: "2-2",
          misconception:
            bad >= 0
              ? wrongEdge
                ? "stat-histogram-bin-misread"
                : undefined
              : !peak && a.peak === top[0].n
                ? "stat-frequency-vs-value"
                : undefined,
          detail: { width: a.width, counts: a.counts, peak: a.peak },
        },
        bad >= 0
          ? [["hintHist"], ["hintHistStep", { a: bins[bad].from, b: bins[bad].to - 1 }]]
          : [["hintPeak"], ["hintPeakStep"]],
      );
      return;
    }
    case "headline": {
      const data = dataFor(w, d);
      const right = a.measure === "median" && near(a.value, median(data));
      // The mean (26.44…) counts however it was rounded, to a whole number or closer.
      const misleading = a.measure === "mean" && Math.abs(a.value - mean(data)) <= 0.5;
      const below = countBelow(data, a.value);
      const n = data.length;
      d.answer = { measure: a.measure, value: a.value, below, n };
      settle(
        d,
        ev,
        {
          ok: right,
          key: right
            ? "headlineOk"
            : misleading
              ? "headlineMisleads"
              : a.measure === "mean"
                ? "headlineNotMean"
                : "headlineNotMedian",
          vars: { value: num(a.value), below, n },
          mechanic: "choose-measure",
          lesson: "2-10",
          misconception: misleading ? "stat-mean-skewed-by-outlier" : undefined,
          detail: { measure: a.measure, value: a.value },
        },
        misleading
          ? [["hintTypical"], ["hintTypicalStep"]]
          : a.measure === "mean"
            ? meanHelp(n)
            : [["hintMedian"], ["hintMedianStep", { n }]],
      );
      return;
    }
    case "mean": {
      const data = dataFor(w, d);
      const m = mean(data);
      const ok = near(a.value, m);
      const sum = data.reduce((s, v) => s + v, 0);
      d.answer = { value: a.value };
      settle(
        d,
        ev,
        {
          ok,
          key: ok ? "meanOk" : a.value > m ? "meanOver" : "meanUnder",
          vars: { value: num(a.value) },
          mechanic: "mean",
          lesson: "2-8",
          misconception: ok
            ? undefined
            : near(a.value, sum)
              ? "stat-summed-instead-of-averaged"
              : near(a.value, median(data))
                ? "stat-mean-vs-median"
                : undefined,
          detail: { value: a.value },
        },
        meanHelp(data.length),
      );
      return;
    }
    case "boxplot": {
      const data = dataFor(w, d);
      const want = fiveNumbers(data);
      const got = a.five;
      const wrong = FIVE.filter((k) => !near(got[k], want[k]));
      d.answer = { ...got };
      settle(
        d,
        ev,
        {
          ok: wrong.length === 0,
          key: wrong.length ? "boxNo" : "boxOk",
          vars: {},
          mechanic: "box-plot",
          lesson: "2-4",
          misconception:
            wrong.length && near(got.q3 - got.q1, range(data)) ? "stat-range-for-iqr" : undefined,
          detail: { five: got },
        },
        // The step starts where the work starts: the ends, then the median, then the halves.
        [
          ["hintBox"],
          [`hintBox_${["min", "max", "median", "q1", "q3"].find((k) => wrong.includes(k))}`],
        ],
      );
      return;
    }
    case "compare": {
      const values = (who) => w.notebook.filter((n) => n.who === who).map((n) => n.v);
      const north = values("north");
      const south = values("south");
      const bad = !near(a.iqr.north, iqr(north))
        ? "north"
        : !near(a.iqr.south, iqr(south))
          ? "south"
          : null;
      const steadier = iqr(north) < iqr(south) ? "north" : "south";
      const byRange = range(north) < range(south) ? "north" : "south";
      const usedRange =
        near(a.iqr.north, range(north)) || near(a.iqr.south, range(south)) || a.pick === byRange;
      const ok = !bad && a.pick === steadier;
      d.answer = { iqr: { ...a.iqr }, pick: a.pick };
      settle(
        d,
        ev,
        {
          ok,
          key: ok ? "compareOk" : bad ? "compareIqrNo" : "compareNo",
          vars: ok ? { iqrN: num(iqr(north)), iqrS: num(iqr(south)) } : {},
          mechanic: "compare-spread",
          lesson: "2-5",
          misconception: !ok && usedRange ? "stat-range-for-iqr" : undefined,
          detail: { iqr: a.iqr, pick: a.pick },
        },
        bad ? [["hintIqr"], [`hintIqr_${bad}`]] : [["hintPick"], ["hintPick"]],
      );
      return;
    }
    case "travel":
      w.p.x = a.x - w.p.w / 2;
      w.p.y = (a.y ?? FLOOR) - w.p.h;
      w.p.vx = w.p.vy = 0;
      return;
  }
}

export const rules = { step, apply };
export { q };
