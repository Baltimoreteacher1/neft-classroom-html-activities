// The Data Chase — simulation rules. No DOM. Deterministic.
//
// Player action -> mathematics -> state change -> visible result. A claim is judged
// only here. A miss closes the desk until new numbers are dealt ({type: "deal"}), so
// nothing that was seen can be handed back.

import { stepBody } from "../../runtime/physics.js";

import { deal, QUESTIONS } from "./deal.js";
import { BOX_MAX, dataFor, FLOOR, LEVELS, notebook } from "./levels.js";
import { binsOf, fiveNumbers, iqr, mad, mean, median, near, num, range, sum } from "./math.js";

export const sourceX = (s, tick) => s.x + Math.round(Math.sin((tick + s.phase) / 90) * 28);
export const FIVE = ["min", "q1", "median", "q3", "max"];
export const manyAnswers = (id) => QUESTIONS.find((x) => x[0] === id)[1];

/** A desk is open once every desk before it is done (and its data is in). */
export function deskOpen(w, d) {
  if (d.done) return false;
  for (const e of w.desks) {
    if (e.id === d.id) break;
    if (!e.done) return false;
  }
  if (d.kind === "sort") return true;
  return w.sources.length > 0 && w.sources.every((s) => s.got);
}

const given = (x, lo = 0, hi = 999) => typeof x === "number" && x >= lo && x <= hi;
const allGiven = (a, n, lo, hi) => Array.isArray(a) && a.length === n && a.every((x) => given(x, lo, hi));

/** Can this be judged at all? null, or why not (never a miss). */
export function refusal(w, d, a) {
  if (d.miss) return "dealFirst";
  switch (a.type) {
    case "sort":
      return allGiven(a.piles, 4, 0, 1) ? null : "needCards";
    case "histogram": {
      if (a.width !== 5 && a.width !== 10) return "needWidth";
      const data = dataFor(w, d);
      return allGiven(a.assign, data.length, 0, binsOf(data, a.width).length - 1) ? null : "needSlips";
    }
    case "headline":
      if (a.measure !== "mean" && a.measure !== "median") return "needMeasure";
      return given(a.value) ? null : "needValue";
    case "mean":
      return given(a.value, 1, 30) ? null : "needLine";
    case "boxplot": {
      const five = FIVE.map((k) => a.five?.[k]);
      if (!five.every((x) => given(x, 0, BOX_MAX))) return "needFive";
      return five.every((x, i) => !i || five[i - 1] <= x) ? null : "needOrder";
    }
    case "compare":
      if (!given(a.iqr?.north, 0, BOX_MAX) || !given(a.iqr?.south, 0, BOX_MAX)) return "needIqr";
      return a.pick === "north" || a.pick === "south" ? null : "needPick";
    case "beam":
      return given(a.value, 0, BOX_MAX) ? null : "needFulcrum";
    case "ribbons":
      return allGiven(a.lengths, 5, 0, BOX_MAX) && given(a.cut, 0.1, BOX_MAX) ? null : "needRibbons";
    case "build":
      return allGiven(a.points, 5, 0, BOX_MAX) ? null : "needBalls";
  }
  return null;
}

const verdict = (ok, key, vars, hint, misconception, lesson, mechanic) => ({ ok, key, vars: vars || {}, hint: ok ? null : hint, misconception: ok ? undefined : misconception, lesson, mechanic });

/** The mathematics of one claim. Pure: the desk's data and the claim in, the truth out. */
export function judge(data, a) {
  switch (a.type) {
    case "sort": {
      const lonely = data.some((id, i) => a.piles[i] === 1 && !manyAnswers(id));
      const filed = data.some((id, i) => a.piles[i] === 0 && manyAnswers(id));
      return verdict(!lonely && !filed, lonely ? "sortLonely" : filed ? "sortFiled" : "sortOk", {}, ["hintSort", "hintSortStep"], "stat-question-no-variability", "2-1", "statistical-question");
    }
    case "histogram": {
      const bins = binsOf(data, a.width);
      const wrong = data.map((v, i) => ({ v, b: a.assign[i] })).filter(({ v, b }) => v < bins[b].from || v >= bins[b].to);
      // An edge value (20) put in the column that ends there, not the one that starts there.
      const edge = wrong.length > 0 && wrong.every(({ v, b }) => v === bins[b].to);
      return verdict(!wrong.length, wrong.length ? "histNo" : "histOk", {}, ["hintHist", "hintHistStep"], edge ? "stat-histogram-bin-misread" : undefined, "2-2", "histogram");
    }
    case "headline": {
      const n = data.length;
      const right = a.measure === "median" && near(a.value, median(data));
      // The mean counts however it was rounded, to a whole number or closer.
      const misleading = a.measure === "mean" && Math.abs(a.value - mean(data)) <= 0.5;
      const below = data.filter((v) => v < a.value).length;
      const key = right ? "headlineOk" : misleading ? "headlineMisleads" : a.measure === "mean" ? "headlineNotMean" : "headlineNotMedian";
      const hint = misleading ? ["hintTypical", "hintTypicalStep"] : a.measure === "mean" ? ["hintMean", "hintMeanStep"] : ["hintMedian", "hintMedianStep"];
      return verdict(right, key, { value: num(a.value), below, n }, hint, misleading ? "stat-mean-skewed-by-outlier" : undefined, a.measure === "median" && !right ? "2-3" : "2-10", "choose-measure");
    }
    case "mean": {
      const m = mean(data);
      const ok = near(a.value, m);
      const tag = near(a.value, sum(data)) ? "stat-summed-instead-of-averaged" : near(a.value, median(data)) ? "stat-mean-vs-median" : undefined;
      return verdict(ok, ok ? "meanOk" : a.value > m ? "meanOver" : "meanUnder", { value: num(a.value) }, ["hintMean", "hintMeanStep"], tag, "2-8", "mean");
    }
    case "boxplot": {
      const want = fiveNumbers(data);
      const wrong = FIVE.filter((k) => !near(a.five[k], want[k]));
      const first = ["min", "max", "median", "q1", "q3"].find((k) => wrong.includes(k));
      const tag = near(a.five.q3 - a.five.q1, range(data)) ? "stat-range-for-iqr" : undefined;
      return verdict(!wrong.length, wrong.length ? "boxNo" : "boxOk", {}, ["hintBox", `hintBox_${first}`], tag, "2-4", "box-plot");
    }
    case "compare": {
      const { north, south } = data;
      const bad = !near(a.iqr.north, iqr(north)) ? "north" : !near(a.iqr.south, iqr(south)) ? "south" : null;
      const steadier = iqr(north) < iqr(south) ? "north" : "south";
      const byRange = range(north) < range(south) ? "north" : "south";
      const usedRange = near(a.iqr.north, range(north)) || near(a.iqr.south, range(south)) || a.pick === byRange;
      const ok = !bad && a.pick === steadier;
      return verdict(ok, ok ? (range(data[steadier]) > range(data[steadier === "north" ? "south" : "north"]) ? "compareOk" : "compareOkShort") : bad ? "compareIqrNo" : "compareNo", ok ? { a: num(iqr(data[steadier])), b: num(iqr(data[steadier === "north" ? "south" : "north"])) } : {}, bad ? ["hintIqr", `hintIqr_${bad}`] : ["hintPick", "hintPickStep"], usedRange ? "stat-range-for-iqr" : undefined, "2-5", "compare-spread");
    }
    case "beam": {
      const m = mean(data);
      const ok = near(a.value, m);
      return verdict(ok, ok ? "beamOk" : a.value > m ? "beamLeft" : "beamRight", { value: num(a.value) }, ["hintBeam", "hintBeamStep"], near(a.value, median(data)) ? "stat-mean-vs-median" : undefined, "2-9", "balance-point");
    }
    case "ribbons": {
      const m = mean(data);
      const want = mad(data);
      const off = data.findIndex((v, i) => !near(a.lengths[i], Math.abs(v - m)));
      const cutOk = near(a.cut, want);
      const ok = off < 0 && cutOk;
      const tag = near(a.cut, sum(data.map((v) => Math.abs(v - m)))) ? "stat-summed-instead-of-averaged" : near(a.cut, m) ? "stat-center-vs-spread" : undefined;
      const key = ok ? "ribbonOk" : off >= 0 ? "ribbonMiss" : a.cut > want ? "cutShort" : "cutSpare";
      return verdict(ok, key, { value: num(a.cut) }, off >= 0 ? ["hintRibbon", "hintRibbonStep"] : ["hintCut", "hintCutStep"], tag, "2-9", "mad");
    }
    case "build": {
      const t = data;
      const m = mean(a.points);
      const s = mad(a.points);
      const meanOk = near(m, t.mean);
      const ok = meanOk && near(s, t.mad);
      const key = ok ? "buildOk" : !meanOk ? "buildMean" : s > t.mad ? "buildWide" : "buildTight";
      return verdict(ok, key, { mean: num(t.mean), mad: num(t.mad) }, !meanOk ? ["hintBuildMean", "hintBuildMeanStep"] : ["hintBuild", "hintBuildStep"], !meanOk ? undefined : near(range(a.points), t.mad) ? "stat-center-vs-spread" : undefined, "2-9", "mad-build");
    }
  }
  return null;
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

function apply(w, a, ev) {
  if (a.type === "travel") {
    w.p.x = a.x - w.p.w / 2;
    w.p.y = (a.y ?? FLOOR) - w.p.h;
    w.p.vx = w.p.vy = 0;
    return;
  }
  if (a.type === "ask") {
    const s = w.sources.find((x) => x.id === a.source);
    if (!s || s.got) return;
    s.got = 1;
    ev.push({ type: "ask", v: notebook(w).length });
    if (w.sources.every((x) => x.got)) ev.push({ type: "allData" });
    return;
  }
  if (a.type === "deal") {
    if (!(a.set in w.deals) || a.n <= w.deals[a.set]) return;
    w.deals[a.set] = a.n;
    w.data[a.set] = deal(w.seed, w.level, a.set, a.n);
    for (const d of w.desks)
      if (d.set === a.set && !d.done) d.answer = d.miss = null;
    ev.push({ type: "dealt", set: a.set });
    return;
  }
  const d = w.desks[a.desk];
  if (!d || !deskOpen(w, d) || KIND[a.type] !== d.kind) {
    ev.push({ type: "refuse", key: "deskLocked" });
    return;
  }
  const no = refusal(w, d, a);
  if (no) {
    ev.push({ type: "refuse", key: no });
    return;
  }
  const data = dataFor(w, d);
  const r = judge(data, a);
  const { type, desk, ...claim } = a;
  // The claim and the data it was judged against: the desk shows both until new numbers.
  d.answer = JSON.parse(JSON.stringify({ ...claim, data }));
  if (r.ok) {
    d.done = 1;
    d.miss = null;
  } else {
    d.tries++;
    d.miss = { key: r.hint[d.tries > 1 ? 1 : 0], step: d.tries > 1 ? 1 : 0 };
  }
  if (a.type === "sort" && r.ok) w.sources = w.trail.map((s) => ({ ...s }));
  ev.push({ type: "outcome", ok: r.ok, key: r.key, vars: r.vars, mechanic: r.mechanic, lesson: r.lesson, misconception: r.misconception, desk: d.id, set: d.set, detail: claim });
}

const KIND = { sort: "sort", histogram: "hist", headline: "headline", mean: "mean", boxplot: "boxplot", compare: "compare", beam: "beam", ribbons: "ribbons", build: "build" };

export const rules = { step, apply };
