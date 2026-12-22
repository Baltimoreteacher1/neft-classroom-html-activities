// The Data Chase — statistics against first principles, every case's data
// designed so the right measure matters, and every level investigated through
// the real rules.
import assert from "node:assert/strict";
import { parseNumber } from "../../math/games/universe/games/data-chase/field.js";
import {
  BOX_MAX,
  createWorld,
  dataFor,
  LEVELS,
} from "../../math/games/universe/games/data-chase/levels.js";
import {
  fiveNumbers,
  histogram,
  iqr,
  mean,
  median,
  outliers,
  range,
  tallest,
} from "../../math/games/universe/games/data-chase/math.js";
import { deskOpen, rules } from "../../math/games/universe/games/data-chase/rules.js";
import { STRINGS } from "../../math/games/universe/games/data-chase/strings.js";
import { Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

// ---------- statistics, recomputed by hand ----------
assert.equal(median([3, 1, 2]), 2);
assert.equal(median([4, 1, 3, 2]), 2.5);
assert.deepEqual(fiveNumbers([10, 12, 13, 15, 16, 18, 19, 21, 24]), {
  min: 10,
  q1: 12.5,
  median: 16,
  q3: 20,
  max: 24,
});
assert.deepEqual(fiveNumbers([8, 14, 15, 15, 16, 16, 17, 18, 30]), {
  min: 8,
  q1: 14.5,
  median: 16,
  q3: 17.5,
  max: 30,
});
assert.deepEqual(
  histogram([12, 15, 18, 20, 21, 22, 25, 28, 30, 34], 5).map((b) => b.n),
  [1, 2, 3, 2, 2],
);
assert.equal(tallest(histogram([12, 15, 18, 20, 21, 22, 25, 28, 30, 34], 10))[0].from, 20);

// ---------- the data is designed so the mathematics matters ----------
{
  const L = LEVELS[1];
  const work = L.sources.map((s) => s.v);
  assert.deepEqual(outliers(work), [95], "level 2 has exactly one outlier");
  const m = mean(work);
  assert.ok(m - median(work) > 5, "the outlier drags the mean well above the median");
  assert.ok(
    work.filter((v) => v < m).length >= work.length - 1,
    "almost everyone is below the mean",
  );
  assert.ok(Number.isInteger(median(work)));
  assert.ok(Number.isInteger(mean(L.tips)), "the tip-jar mean is a whole number");
  // Regression: mean and median were both 7, so finding the median passed the mean desk.
  assert.notEqual(mean(L.tips), median(L.tips), "the tip jar tells the mean from the median");
}
{
  const L = LEVELS[2];
  const north = L.sources.filter((s) => s.who === "north").map((s) => s.v);
  const south = L.sources.filter((s) => s.who === "south").map((s) => s.v);
  assert.ok(iqr(south) < iqr(north), "south is more consistent by IQR");
  assert.ok(range(south) > range(north), "...but has the larger range: the trap is real");
  assert.equal(median(north), median(south), "same center, so only spread decides");
  const sorted = (a) => a.every((x, i) => !i || a[i - 1] <= x);
  assert.ok(!sorted(north) && !sorted(south), "putting the values in order is the student's work");
  assert.ok(Math.max(...north, ...south) <= BOX_MAX, "every value fits the shared number line");
}

// ---------- play through the rules ----------
/** Every line an outcome can say exists in both languages and has all its values. */
function speaks(o, w) {
  const lines = [
    [o.key, o.vars],
    ...w.desks.filter((d) => d.hint).map((d) => [d.hint.key, d.hint.vars]),
  ];
  for (const lang of ["en", "es"])
    for (const [key, vars] of lines) {
      assert.ok(STRINGS[lang][key], `${lang}: ${key}`);
      for (const [, name] of STRINGS[lang][key].matchAll(/\{(\w+)\}/g))
        assert.ok(name in vars, `${lang} ${key}: {${name}}`);
    }
}
function play(index) {
  const sim = new Simulation(rules, createWorld(index, 4));
  const tl = new Timeline(sim);
  const log = [];
  const act = (a) => {
    tl.mark("x", { en: a.type, es: a.type }, a);
    sim.drain(log);
    const o = log.filter((e) => e.type === "outcome").at(-1);
    if (o) speaks(o, sim.world);
    return o;
  };
  /** Sent back without being judged: no outcome, no try. */
  const refused = (a) => {
    const n = log.filter((e) => e.type === "outcome").length;
    const tries = sim.world.desks[a.desk].tries;
    act(a);
    assert.equal(log.filter((e) => e.type === "outcome").length, n, "a refusal is not a miss");
    assert.equal(sim.world.desks[a.desk].tries, tries);
    return log.filter((e) => e.type === "refuse").at(-1).key;
  };
  const collect = () => {
    for (const s of sim.world.sources) if (!s.got) act({ type: "ask", source: s.id });
  };
  return { sim, tl, log, act, refused, collect, w: () => sim.world };
}

{
  const g = play(0);
  let o;
  for (const [q, shown] of [
    ["okafor", 17],
    ["bus", 7],
  ]) {
    const before = g.log.filter((e) => e.type === "outcome").length;
    g.act({ type: "question", desk: 0, q });
    assert.equal(g.w().sources.length, 1, "one source can answer");
    assert.equal(
      g.log.filter((e) => e.type === "outcome").length,
      before,
      "the question is not marked before it is asked",
    );
    g.collect();
    o = g.log.filter((e) => e.type === "outcome").at(-1);
    assert.deepEqual(
      [o.ok, o.key, o.misconception],
      [false, `lonely_${q}`, "stat-question-no-variability"],
    );
    assert.deepEqual(
      g.w().notebook.map((n) => n.v),
      [shown],
      "one dot, and it answers the question that was asked",
    );
    assert.equal(g.w().desks[0].done, 0);
  }
  o = g.act({ type: "question", desk: 0, q: "class" });
  assert.equal(o.ok, true);
  assert.equal(g.w().sources.length, 10);
  assert.equal(deskOpen(g.w(), g.w().desks[1]), false, "the histogram desk waits for the data");
  g.collect();
  assert.ok(deskOpen(g.w(), g.w().desks[1]));
  const hist = (counts, peak, width = 5) => ({ type: "histogram", desk: 1, width, counts, peak });
  assert.equal(g.refused(hist([1, 2, null, 2, 2], 20)), "needCounts");
  assert.equal(g.refused(hist([1, 2, 3], 20)), "needCounts");
  // Edge values counted in the bar that ends there.
  o = g.act(hist([2, 2, 3, 2, 1], 20));
  assert.deepEqual([o.ok, o.key, o.misconception], [false, "histNo", "stat-histogram-bin-misread"]);
  assert.equal(g.w().desks[1].hint.key, "hintHist", "the first help is the method");
  // Regression: a miss used to draw the true histogram with its counts.
  assert.deepEqual(g.w().desks[1].answer.counts, [2, 2, 3, 2, 1], "the board holds only my counts");
  assert.deepEqual(o.vars, {}, "and the message holds no counts");
  o = g.act(hist([1, 1, 3, 2, 2], 20));
  assert.deepEqual(
    g.w().desks[1].hint,
    { key: "hintHistStep", vars: { a: 15, b: 19 } },
    "then one bar to recount, without its count",
  );
  o = g.act(hist([1, 2, 3, 2, 2], 3));
  assert.deepEqual(
    [o.ok, o.key, o.misconception],
    [false, "histPeakNo", "stat-frequency-vs-value"],
  );
  o = g.act(hist([1, 2, 3, 2, 2], 20));
  assert.equal(o.ok, true);
  assert.ok(g.w().done || g.w().desks.every((d) => d.done));
}
{
  const g = play(1);
  g.collect();
  const data = dataFor(g.w(), g.w().desks[1]);
  let o = g.act({
    type: "headline",
    desk: 1,
    measure: "mean",
    value: Math.round(mean(data) * 2) / 2,
  });
  assert.deepEqual(
    [o.ok, o.misconception, o.vars.below],
    [false, "stat-mean-skewed-by-outlier", 8],
    "8 of 9 are below the mean",
  );
  // A typed mean is recognised however it is rounded.
  for (const value of [26.44, 26.4, 26]) {
    o = g.act({ type: "headline", desk: 1, measure: "mean", value });
    assert.equal(o.key, "headlineMisleads", String(value));
  }
  assert.equal(g.refused({ type: "headline", desk: 1, measure: null, value: 18 }), "needMeasure");
  assert.equal(
    g.refused({ type: "headline", desk: 1, measure: "mean", value: null }),
    "needHeadline",
  );
  o = g.act({ type: "headline", desk: 1, measure: "median", value: 19 });
  assert.deepEqual([o.ok, o.key], [false, "headlineNotMedian"]);
  o = g.act({ type: "headline", desk: 1, measure: "median", value: 18 });
  assert.equal(o.ok, true);
  o = g.act({ type: "mean", desk: 2, value: 36 });
  assert.deepEqual(
    [o.ok, o.key, o.misconception],
    [false, "meanOver", "stat-summed-instead-of-averaged"],
  );
  o = g.act({ type: "mean", desk: 2, value: 4.5 });
  assert.deepEqual([o.ok, o.key, o.misconception], [false, "meanUnder", "stat-mean-vs-median"]);
  o = g.act({ type: "mean", desk: 2, value: 6 });
  assert.equal(o.ok, true);
}
{
  const g = play(2);
  const compare = (north, south, pick) => ({
    type: "compare",
    desk: 3,
    iqr: { north, south },
    pick,
  });
  assert.equal(g.refused(compare(7.5, 3, "south")), "deskLocked", "compare needs the box plots");
  g.collect();
  let o = g.act({
    type: "boxplot",
    desk: 1,
    five: { min: 10, q1: 13, median: 16, q3: 19, max: 24 },
  });
  assert.equal(o.ok, false, "inclusive-style quartiles are not the lesson's");
  // Regression: a miss used to list the wrong numbers by their internal names.
  assert.deepEqual([o.vars, g.w().desks[1].hint.key], [{}, "hintBox"]);
  const five = { min: 10, q1: 13, median: 16, q3: 20, max: 24 };
  assert.equal(g.refused({ type: "boxplot", desk: 1, five: { ...five, q3: 12 } }), "needOrder");
  assert.equal(g.refused({ type: "boxplot", desk: 1, five: { ...five, max: 90 } }), "needFive");
  g.act({ type: "boxplot", desk: 1, five });
  assert.equal(g.w().desks[1].hint.key, "hintBox_q1");
  o = g.act({ type: "boxplot", desk: 1, five: { min: 10, q1: 12.5, median: 16, q3: 20, max: 24 } });
  assert.equal(o.ok, true);
  o = g.act({
    type: "boxplot",
    desk: 2,
    five: { min: 8, q1: 14.5, median: 16, q3: 17.5, max: 30 },
  });
  assert.equal(o.ok, true);
  assert.equal(g.refused(compare(7.5, null, "south")), "needIqr");
  assert.equal(g.refused(compare(7.5, 3, null)), "needPick");
  o = g.act(compare(14, 22, "north"));
  assert.deepEqual([o.ok, o.key, o.misconception], [false, "compareIqrNo", "stat-range-for-iqr"]);
  assert.deepEqual(o.vars, {}, "a miss does not state the IQRs");
  o = g.act(compare(7.5, 3, "north"));
  assert.deepEqual([o.ok, o.key, o.misconception], [false, "compareNo", "stat-range-for-iqr"]);
  o = g.act(compare(7.5, 3.5, "south"));
  assert.equal(o.ok, false, "the right district with a wrong IQR is not enough");
  o = g.act(compare(7.5, 3, "south"));
  assert.equal(o.ok, true);
  for (let i = 0; i < 3; i++) g.tl.step(0);
  g.sim.drain(g.log);
  assert.ok(g.log.some((e) => e.type === "complete"));
  const r = g.tl.replay(g.tl.head);
  while (r.pump());
  assert.ok(r.verify());
  r.end();
}

// Every bin width can be published, each with its own counts.
for (const width of LEVELS[0].desks[1].widths) {
  const g = play(0);
  g.act({ type: "question", desk: 0, q: "class" });
  g.collect();
  const bins = histogram(dataFor(g.w(), g.w().desks[1]), width);
  const o = g.act({
    type: "histogram",
    desk: 1,
    width,
    counts: bins.map((b) => b.n),
    peak: tallest(bins)[0].from,
  });
  assert.equal(o.ok, true, `width ${width}`);
}
assert.equal(parseNumber("12 1/2"), 12.5);
assert.equal(parseNumber("12,5"), 12.5);
assert.equal(parseNumber(""), null);

// ---------- regression: the boards themselves, drawn on a recording canvas ----------
// North and South used to sit on separate boards with different scales, one over the other;
// and a wrong bin drew the true counts.
{
  const texts = [];
  const rects = [];
  const grad = { addColorStop() {} };
  const ctx = new Proxy(
    {
      fillText: (t, x, y) => texts.push({ t, x, y }),
      strokeRect: (x, y, w, h) => rects.push({ x, y, w, h }),
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
      measureText: () => ({ width: 10 }),
    },
    { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true },
  );
  const { draw } = await import("../../math/games/universe/games/data-chase/render.js");
  const view = { deskName: () => "", factcheck: () => "", setName: (s) => s, leftOver: "" };

  const g = play(2);
  g.collect();
  const five = {
    north: { min: 10, q1: 12.5, median: 16, q3: 20, max: 24 },
    south: { min: 8, q1: 14.5, median: 16, q3: 17.5, max: 30 },
  };
  g.act({ type: "boxplot", desk: 1, five: five.north });
  g.act({ type: "boxplot", desk: 2, five: five.south });
  draw(ctx, g.w(), 0, view);
  const boxes = rects.filter((r) => r.h === 24);
  assert.equal(boxes.length, 2);
  const [n, s] = boxes;
  assert.ok(Math.abs(n.w / 7.5 - s.w / 3) < 1e-9, "one scale: box widths compare as the IQRs do");
  assert.ok(
    Math.abs(s.x - n.x - 2 * (n.w / 7.5)) < 1e-9,
    "one number line: 14.5 is 2 units right of 12.5",
  );
  assert.ok(Math.abs(n.y - s.y) > 60, "neither box covers the other");

  const h = play(0);
  h.act({ type: "question", desk: 0, q: "class" });
  h.collect();
  h.act({ type: "histogram", desk: 1, width: 5, counts: [9, 9, 9, 9, 9], peak: 10 });
  texts.length = 0;
  draw(ctx, h.w(), 0, view);
  const board = texts.filter((x) => x.y > 110 && x.y < 395 && x.x > 2050).map((x) => x.t);
  assert.equal(board.filter((t) => t === "9").length, 5, "the bars carry my counts");
  for (const t of ["1", "2", "3"])
    assert.ok(!board.includes(t), `the true count ${t} is not shown`);
}

console.log("PASS data chase: statistics, designed data, three investigations played");
