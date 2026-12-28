// The Data Chase — statistics against first principles, every dealt case checked over many
// seeds, every desk judged both ways, every miss line proven true, and the levels played
// through the real rules. `--rates` also prints what guessing and shortcuts would win.
import assert from "node:assert/strict";
import { layout, padArea } from "../../math/games/universe/games/data-chase/benches.js";
import { deal, QUESTIONS } from "../../math/games/universe/games/data-chase/deal.js";
import {
  BOX_MAX,
  createWorld,
  dataFor,
  LEVELS,
} from "../../math/games/universe/games/data-chase/levels.js";
import {
  binsOf,
  fiveNumbers,
  iqr,
  mad,
  mean,
  median,
  range,
  TYPE_PAUSE,
  typeKey,
} from "../../math/games/universe/games/data-chase/math.js";
import {
  deskOpen,
  FIVE,
  judge,
  manyAnswers,
  refusal,
  rules,
} from "../../math/games/universe/games/data-chase/rules.js";
import { STRINGS } from "../../math/games/universe/games/data-chase/strings.js";
import { Simulation } from "../../math/games/universe/runtime/sim.js";
import { Timeline } from "../../math/games/universe/runtime/timeline.js";

const SEEDS = 1500;
const DEALS = 3;

// ---------- the statistics, against hand work ----------
assert.equal(median([3, 1, 2]), 2);
assert.equal(median([4, 1, 3, 2]), 2.5);
assert.deepEqual(fiveNumbers([10, 12, 13, 15, 16, 18, 19, 21, 24]), {
  min: 10,
  q1: 12.5,
  median: 16,
  q3: 20,
  max: 24,
});
assert.equal(mad([2, 4, 6, 8, 10]), 2.4);
assert.deepEqual(binsOf([12, 20, 34], 10), [
  { from: 10, to: 20 },
  { from: 20, to: 30 },
  { from: 30, to: 40 },
]);

// ---------- saved games, links and reports keep their ids ----------
assert.deepEqual(
  LEVELS.map((l) => l.id),
  ["the-tip", "the-outlier", "two-districts", "steady-shots"],
);
assert.equal(LEVELS[3].lesson, "2-9");

// ---------- both languages say the same things ----------
const names = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.es).sort());
for (const [k, v] of Object.entries(STRINGS.en)) {
  assert.deepEqual(names(v), names(STRINGS.es[k]), `placeholders of ${k}`);
  if (/^(i_|d_|hint)/.test(k))
    for (const s of [v, STRINGS.es[k]])
      assert.ok(s.split(/(?<=[.?!])\s+/).length <= 2, `${k}: two short sentences`);
}
for (const [id] of QUESTIONS) assert.ok(STRINGS.en[`q_${id}`] && STRINGS.es[`q_${id}`], id);

/** Every line a verdict can say exists, with all its values. */
function speaks(r) {
  for (const key of [r.key, ...(r.hint || [])])
    for (const lang of ["en", "es"]) {
      assert.ok(STRINGS[lang][key], `${lang}: ${key}`);
      for (const n of names(STRINGS[lang][key])) assert.ok(n in r.vars, `${lang} ${key}: {${n}}`);
    }
}
const sum = (a) => a.reduce((x, y) => x + y, 0);
const sorted = (a) => a.every((v, i) => !i || a[i - 1] <= v);

/** Every dealt set, over many seeds and new deals, has the property its desk needs. */
function each(level, set, check) {
  for (let seed = 1; seed <= SEEDS; seed++)
    for (let n = 0; n < DEALS; n++) check(deal(seed, level, set, n), seed, n);
}
function right(data, claim) {
  const r = judge(data, claim);
  speaks(r);
  assert.equal(r.ok, true, `refused a right answer: ${JSON.stringify([data, claim])}`);
  return r;
}
function wrong(data, claim) {
  const r = judge(data, claim);
  speaks(r);
  assert.equal(r.ok, false, `accepted a wrong answer: ${JSON.stringify([data, claim])}`);
  return r;
}

// ---------- the question cards ----------
each(0, "cards", (ids) => {
  const piles = ids.map(manyAnswers);
  assert.equal(new Set(ids).size, 4);
  assert.ok(sum(piles) >= 1 && sum(piles) <= 3, "both trays are needed");
  right(ids, { type: "sort", piles });
  for (let mask = 0; mask < 16; mask++) {
    const p = [0, 1, 2, 3].map((i) => (mask >> i) & 1);
    if (p.join() === piles.join()) continue;
    const r = wrong(ids, { type: "sort", piles: p });
    // The miss line names a card that really is in the wrong tray.
    const lonely = p.some((v, i) => v && !piles[i]);
    assert.equal(r.key, lonely ? "sortLonely" : "sortFiled");
  }
});

// ---------- the histogram ----------
each(0, "class", (data) => {
  assert.equal(data.length, 10);
  assert.ok(data.filter((v) => v % 5 === 0).length >= 2, "some commutes sit on an edge");
  for (const width of [5, 10]) {
    const bins = binsOf(data, width);
    const assign = data.map((v) => bins.findIndex((b) => v >= b.from && v < b.to));
    right(data, { type: "histogram", width, assign });
    for (let i = 0; i < data.length; i++)
      for (let b = 0; b < bins.length; b++)
        if (b !== assign[i]) wrong(data, { type: "histogram", width, assign: assign.with(i, b) });
  }
});

// ---------- the headline ----------
each(1, "work", (data) => {
  const med = median(data);
  const m = mean(data);
  assert.ok(m - med > 6, "the outlier drags the mean away");
  assert.ok(Number.isInteger(med) && Math.max(...data) <= 100);
  assert.notEqual(data[4], med, "the middle of the unsorted list is not the median");
  right(data, { type: "headline", measure: "median", value: med });
  for (const d of [-1, -0.5, 0.5, 1])
    wrong(data, { type: "headline", measure: "median", value: med + d });
  const misled = wrong(data, { type: "headline", measure: "mean", value: Math.round(m) });
  assert.equal(misled.key, "headlineMisleads");
  assert.equal(misled.vars.below, data.filter((v) => v < Number(misled.vars.value)).length);
  assert.ok(misled.vars.below > 1, "the plural line stays true");
  wrong(data, { type: "headline", measure: "mean", value: med });
});

// ---------- the tip jars ----------
each(1, "tips", (data) => {
  const m = mean(data);
  assert.ok(Number.isInteger(m) && m >= 4 && Math.abs(m - median(data)) >= 1);
  right(data, { type: "mean", value: m });
  for (let v = 1; v <= 30; v++)
    if (v !== m)
      assert.equal(wrong(data, { type: "mean", value: v }).key, v > m ? "meanOver" : "meanUnder");
});

// ---------- the box rigs and the front page ----------
for (const set of ["north", "south"])
  each(2, set, (data) => {
    const five = fiveNumbers(data);
    assert.ok(data.length === 9 && !sorted(data) && Math.max(...data) <= BOX_MAX);
    right(data, { type: "boxplot", five });
    for (const k of FIVE)
      for (const d of [-0.5, 0.5])
        wrong(data, { type: "boxplot", five: { ...five, [k]: five[k] + d } });
  });
each(2, "front", (data) => {
  const [n, s] = [iqr(data.north), iqr(data.south)];
  const tight = n < s ? "north" : "south";
  const loose = n < s ? "south" : "north";
  assert.ok(Math.abs(n - s) >= 3);
  assert.ok(Math.abs(range(data[tight]) - range(data[loose])) >= 4);
  const claim = { type: "compare", iqr: { north: n, south: s }, pick: tight };
  const ok = right(data, claim);
  assert.ok(Number(ok.vars.a) < Number(ok.vars.b));
  assert.equal(wrong(data, { ...claim, pick: loose }).key, "compareNo");
  for (const k of ["north", "south"])
    assert.equal(
      wrong(data, { ...claim, iqr: { ...claim.iqr, [k]: claim.iqr[k] + 0.5 } }).key,
      "compareIqrNo",
    );
});

{
  // Whisker length must not decide the front page: each way round about half the time.
  let longer = 0;
  let total = 0;
  each(2, "front", (d) => {
    const [t, w] = iqr(d.north) < iqr(d.south) ? [d.north, d.south] : [d.south, d.north];
    longer += range(t) > range(w) ? 1 : 0;
    total++;
  });
  assert.ok(longer / total > 0.45 && longer / total < 0.55, `longer range wins ${longer / total}`);
}

// ---------- typing on a dial: the dial never shows a number that was not typed ----------
function typed(keys, max, start = { buffer: "", value: null }) {
  let { buffer, value } = start;
  for (const k of keys) {
    buffer = typeKey(buffer, k, { max, value });
    value = buffer === "" ? null : Number.parseFloat(buffer);
  }
  return { buffer, value };
}
assert.equal(typed("12", 40, typed("11", 40)).value, 12);
assert.equal(typed("7", 40, typed("8", 40)).value, 7);
assert.equal(typed("22", 100, typed("24", 100)).value, 22);
assert.equal(typed("4.4", 40).value, 4.4);
assert.equal(typed("2.8", 40, typed("4.4", 40)).value, 2.8);
assert.equal(typed("10", 30).value, 10);
assert.equal(typeKey("8", "7", { max: 100, value: 8, idle: true }), "7", "a pause starts again");
assert.equal(typeKey("8", "7", { max: 100, value: 9 }), "7", "a turned dial starts again");
assert.equal(typeKey("12", "Backspace", { max: 40, value: 12, idle: true }), "1");
assert.ok(TYPE_PAUSE >= 1000);
for (const max of [30, 40, 100])
  for (let was = 0; was <= max; was++)
    for (let now = 0; now <= max; now++) {
      const v = typed(String(now), max, typed(String(was), max)).value;
      // The new number (or its own end), or all the digits read as one number that fits.
      // Never a number cut out of the old one and the new one together.
      const joined = Number(`${was}${now}`);
      assert.ok(
        `${now}`.endsWith(`${v}`) || (joined <= max && v === joined),
        `${was} then ${now} on ${max}: ${v}`,
      );
    }

for (const max of [30, 40, 100])
  assert.equal(typed("7", max, typed("12", max)).value, 7, `12 then 7 on ${max}`);

// ---------- the number keys cover nothing the student reads ----------
for (const [w, h, scale] of [
  [360, 582, 0.72],
  [390, 786, 0.78],
  [730, 390, 390 / 540],
  [844, 390, 390 / 540],
  [1366, 768, 768 / 540],
]) {
  const L = layout({ W: Math.round(w / scale), H: Math.round(h / scale), scale });
  const p = padArea(L);
  const [a, b] = [p, L.art];
  const apart = a.y + a.h <= b.y || a.x >= b.x + b.w || a.x + a.w <= b.x;
  assert.ok(apart, `${w}x${h}: keys over the desk`);
  assert.ok(p.y + p.h <= L.act.y, `${w}x${h}: keys over the button`);
  // And the keys fit the room: 2 rows of 7 on a tall screen, 4 of 4 beside the desk.
  const need = L.narrow ? [334, 99] : [193, 195];
  assert.ok(p.w * scale >= need[0] && p.h * scale >= need[1], `${w}x${h}: room for the keys`);
}

// ---------- Steady Shots: balance point, distances, mean absolute deviation ----------
each(3, "games", (data) => {
  const m = mean(data);
  assert.ok(Number.isInteger(m) && m !== median(data));
  right(data, { type: "beam", value: m });
  for (let v = 0; v <= BOX_MAX; v += 0.5) {
    if (v === m) continue;
    const r = wrong(data, { type: "beam", value: v });
    // "The left end drops": more turning weight lies left of the fulcrum.
    const turn = sum(data.map((x) => x - v));
    assert.equal(r.key, turn < 0 ? "beamLeft" : "beamRight");
  }
});
each(3, "rival", (data) => {
  const m = mean(data);
  const lengths = data.map((v) => Math.abs(v - m));
  const spread = sum(lengths) / 5;
  const cut = Math.round(spread * 10) / 10;
  assert.ok(Math.abs(cut - spread) < 1e-9, "the share is exact in tenths");
  right(data, { type: "ribbons", lengths, cut });
  for (const d of [-0.2, 0.2]) {
    const r = wrong(data, { type: "ribbons", lengths, cut: Math.round((cut + d) * 10) / 10 });
    assert.equal(r.key, d > 0 ? "cutShort" : "cutSpare");
  }
  for (let i = 0; i < 5; i++)
    assert.equal(
      wrong(data, { type: "ribbons", lengths: lengths.with(i, lengths[i] + 1), cut }).key,
      "ribbonMiss",
    );
});
each(3, "target", (t) => {
  const half = Math.round(t.mad * 5) / 2;
  const points = [t.mean - half, t.mean + half, t.mean, t.mean, t.mean];
  assert.ok(points.every((p) => p >= 0 && p <= BOX_MAX && Number.isInteger(p * 2)));
  right(t, { type: "build", points });
  assert.equal(wrong(t, { type: "build", points: points.with(4, t.mean + 2) }).key, "buildMean");
  const wider = [t.mean - half - 1, t.mean + half + 1, t.mean, t.mean, t.mean];
  assert.equal(wrong(t, { type: "build", points: wider }).key, "buildWide");
  assert.equal(wrong(t, { type: "build", points: Array(5).fill(t.mean) }).key, "buildTight");
});

// ---------- a new deal is new numbers ----------
for (const [level, set] of [
  [0, "class"],
  [1, "work"],
  [1, "tips"],
  [2, "north"],
  [2, "front"],
  [3, "games"],
  [3, "rival"],
])
  for (let seed = 1; seed <= 300; seed++)
    assert.notDeepEqual(deal(seed, level, set, 0), deal(seed, level, set, 1), `${set} ${seed}`);

// ---------- the levels, played through the real rules ----------
/** The right claim for a desk. */
function answer(w, d) {
  const data = dataFor(w, d);
  if (d.kind === "sort") return { type: "sort", piles: data.map(manyAnswers) };
  if (d.kind === "hist") {
    const bins = binsOf(data, 5);
    const assign = data.map((v) => bins.findIndex((b) => v >= b.from && v < b.to));
    return { type: "histogram", width: 5, assign };
  }
  if (d.kind === "headline") return { type: "headline", measure: "median", value: median(data) };
  if (d.kind === "mean") return { type: "mean", value: mean(data) };
  if (d.kind === "beam") return { type: "beam", value: mean(data) };
  if (d.kind === "boxplot") return { type: "boxplot", five: fiveNumbers(data) };
  if (d.kind === "compare") {
    const [n, s] = [iqr(data.north), iqr(data.south)];
    return { type: "compare", iqr: { north: n, south: s }, pick: n < s ? "north" : "south" };
  }
  if (d.kind === "ribbons") {
    const lengths = data.map((v) => Math.abs(v - mean(data)));
    return { type: "ribbons", lengths, cut: Math.round(mad(data) * 10) / 10 };
  }
  const half = Math.round(data.mad * 5) / 2;
  return {
    type: "build",
    points: [data.mean - half, data.mean + half, data.mean, data.mean, data.mean],
  };
}
/** A complete but wrong claim. */
function slipUp(w, d) {
  const a = JSON.parse(JSON.stringify(answer(w, d)));
  if (a.piles) a.piles[0] ^= 1;
  else if (a.assign) a.assign[0] = a.assign[0] ? 0 : 1;
  else if (a.value !== undefined) a.value += 1;
  else if (a.five) a.five.max += 0.5;
  else if (a.iqr) a.iqr.north += 0.5;
  else if (a.lengths) a.lengths[0] += 1;
  else a.points[4] += 2;
  return a;
}

for (let level = 0; level < LEVELS.length; level++) {
  const sim = new Simulation(rules, createWorld(level, 77));
  const tl = new Timeline(sim);
  const log = [];
  const act = (a) => {
    tl.mark("x", { en: a.type, es: a.type }, a);
    sim.drain(log);
  };
  const w = () => sim.world;
  const last = (type) => log.filter((e) => e.type === type).at(-1);
  const collect = () => {
    for (const s of w().sources) if (!s.got) act({ type: "ask", source: s.id });
  };
  for (let i = 0; i < w().desks.length; i++) {
    collect();
    const later = w().desks[i + 1];
    if (later) {
      assert.equal(deskOpen(w(), later), false, "desks open in order");
      act({ ...answer(w(), later), desk: later.id });
      assert.equal(last("refuse").key, "deskLocked");
    }
    const d = () => w().desks[i];
    const outcomes = () => log.filter((e) => e.type === "outcome").length;
    const before = outcomes();
    act({ type: answer(w(), d()).type, desk: i });
    assert.equal(outcomes(), before, "an empty claim is not a miss");
    assert.equal(d().tries, 0);
    act({ ...slipUp(w(), d()), desk: i });
    assert.equal(last("outcome").ok, false);
    assert.ok(d().miss && d().tries === 1);
    // The same numbers cannot be answered again.
    assert.equal(refusal(w(), d(), answer(w(), d())), "dealFirst");
    act({ ...answer(w(), d()), desk: i });
    assert.equal(d().done, 0);
    const set = d().set;
    const old = JSON.stringify(w().data[set]);
    act({ type: "deal", set, n: w().deals[set] + 1 });
    assert.equal(d().miss, null);
    if (set !== "cards" && set !== "target") assert.notEqual(JSON.stringify(w().data[set]), old);
    act({ type: "deal", set, n: 0 });
    assert.equal(w().deals[set], 1, "a deal never goes back");
    // A restart or reload hands the saved deal back to the world.
    assert.deepEqual(createWorld(level, 77, w().deals).data[set], w().data[set]);
    if (level === 0 && i === 0) assert.equal(w().sources.length, 0, "no data, nobody to ask");
    collect();
    act({ ...answer(w(), d()), desk: i });
    assert.equal(d().done, 1, `${LEVELS[level].id} desk ${i}`);
  }
  for (let i = 0; i < 3; i++) tl.step(0);
  sim.drain(log);
  assert.ok(last("complete"));
  const r = tl.replay(tl.head);
  while (r.pump());
  assert.ok(r.verify());
  r.end();
}

// ---------- what guessing wins ----------
/** The best single guess, repeated on every seed. */
function constant(level, set, key) {
  const seen = new Map();
  for (let seed = 1; seed <= 4000; seed++) {
    const k = String(key(deal(seed, level, set, 0)));
    seen.set(k, (seen.get(k) || 0) + 1);
  }
  return Math.max(...seen.values()) / 4000;
}
function share(level, set, test) {
  let n = 0;
  for (let seed = 1; seed <= 4000; seed++) n += test(deal(seed, level, set, 0)) ? 1 : 0;
  return n / 4000;
}
const rates = {
  "front page, pick the longer whiskers": share(
    2,
    "front",
    (d) => iqr(d.north) < iqr(d.south) === range(d.north) > range(d.south),
  ),
  "stamps, best fixed pattern": constant(0, "cards", (ids) => ids.map(manyAnswers)),
  "typical commute, best fixed value": constant(1, "work", median),
  "typical commute, 5th as heard": share(1, "work", (d) => d[4] === median(d)),
  "tip line, best fixed value": constant(1, "tips", mean),
  "tip line, middle tip": share(1, "tips", (d) => mean(d) === median(d)),
  "box plot, read unsorted": share(2, "north", (d) => {
    const five = fiveNumbers(d);
    return five.median === d[4] && five.min === d[0] && five.max === d[8];
  }),
  "steadier district, fixed pick": constant(2, "front", (d) =>
    iqr(d.north) < iqr(d.south) ? "north" : "south",
  ),
  "both IQRs, best fixed pair": constant(2, "front", (d) => [iqr(d.north), iqr(d.south)]),
  "balance point, best fixed value": constant(3, "games", mean),
  "balance point, midrange": share(
    3,
    "games",
    (d) => (Math.min(...d) + Math.max(...d)) / 2 === mean(d),
  ),
  "MAD, best fixed value": constant(3, "rival", mad),
};
for (const [what, rate] of Object.entries(rates)) {
  // A pick between two districts is one part of a claim that also needs both IQRs.
  if (!/fixed pick|longer whiskers/.test(what)) assert.ok(rate <= 0.2, `${what}: ${rate}`);
  if (process.argv.includes("--rates")) console.log(`${what}: ${(rate * 100).toFixed(1)}%`);
}

console.log("PASS data chase: dealt cases, both-way judging, four levels played");
