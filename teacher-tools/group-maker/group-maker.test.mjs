import assert from "node:assert/strict";
import { capacities, checkGroups, groupCount, makeGroups, moveStudent, mulberry32, reconcile } from "./grouping.js";
import { autoSeat, fitSeats, layoutFor, swapSeats } from "./seating.js";

const mk = (n, f = {}) =>
  Array.from({ length: n }, (_, i) => ({
    id: `s${i}`,
    name: `Student ${i}`,
    wida: (i % 6) + 1,
    lang: ["Spanish", "Arabic", "Haitian Creole", ""][i % 4],
    note: "",
    ...f,
  }));
const sizes = (r) => r.groups.map((g) => g.length);
const flat = (r) => r.groups.flat().sort();

// PRNG and counts.
assert.deepEqual([mulberry32(5)(), mulberry32(5)()], [mulberry32(5)(), mulberry32(5)()]);
assert.equal(groupCount(7, 2), 3);
assert.equal(groupCount(8, 3), 3);
assert.equal(groupCount(1, 4), 1);
assert.deepEqual(capacities(7, 3, []), [3, 2, 2]);
assert.deepEqual(capacities(6, 3, [0, 4]), [1, 4, 1]);

// Every student once, sizes within one, same seed same result, every strategy.
for (const strategy of ["mixed", "same", "lang", "random"]) {
  for (const n of [1, 2, 7, 12, 25]) {
    const st = mk(n);
    const a = makeGroups({ students: st, strategy, size: 3, seed: 9 });
    assert.deepEqual(flat(a), st.map((s) => s.id).sort(), `${strategy} ${n} everyone once`);
    assert.ok(Math.max(...sizes(a)) - Math.min(...sizes(a)) <= 1, `${strategy} ${n} sizes`);
    assert.deepEqual(makeGroups({ students: st, strategy, size: 3, seed: 9 }).groups, a.groups, "seeded");
  }
}
assert.deepEqual(makeGroups({ students: [] }).groups, []);

// A different seed gives a different random arrangement.
const big = mk(20);
assert.notDeepEqual(
  makeGroups({ students: big, strategy: "random", size: 4, seed: 1 }).groups,
  makeGroups({ students: big, strategy: "random", size: 4, seed: 2 }).groups,
);

// Mixed pairs put high with low; same-level pairs sit close.
const lv = [1, 1, 2, 3, 4, 5, 5, 6].map((wida, i) => ({ id: `p${i}`, name: `P${i}`, wida, lang: "", note: "" }));
const spread = (r, st) => r.groups.map((g) => Math.abs(st.find((s) => s.id === g[0]).wida - st.find((s) => s.id === g[1]).wida));
const mixed = makeGroups({ students: lv, strategy: "mixed", size: 2, seed: 3 });
const same = makeGroups({ students: lv, strategy: "same", size: 2, seed: 3 });
const sum = (a) => a.reduce((x, y) => x + y, 0);
assert.ok(sum(spread(mixed, lv)) > sum(spread(same, lv)));
assert.ok(spread(same, lv).every((d) => d <= 1), "same-level pairs differ by at most one level");

// Home language: a level 1-2 student is paired with a higher-level speaker of their language.
const lang = [
  { id: "a", name: "A", wida: 1, lang: "Spanish" },
  { id: "b", name: "B", wida: 5, lang: "Spanish" },
  { id: "c", name: "C", wida: 2, lang: "Arabic" },
  { id: "d", name: "D", wida: 4, lang: "Arabic" },
  { id: "e", name: "E", wida: 3, lang: "Korean" },
  { id: "f", name: "F", wida: 3, lang: "" },
];
const lr = makeGroups({ students: lang, strategy: "lang", size: 2, seed: 4 });
const gOf = (r, id) => r.groups.find((g) => g.includes(id));
assert.ok(gOf(lr, "a").includes("b"));
assert.ok(gOf(lr, "c").includes("d"));
assert.ok(lr.notes.some((n) => n.type === "language" && n.ids[0] === "e"), "unmatched speaker is flagged");
assert.ok(lr.notes.some((n) => n.type === "language-blank"));

// Constraints hold when satisfiable.
const st = mk(16);
for (let seed = 1; seed <= 12; seed++) {
  const r = makeGroups({
    students: st,
    strategy: "mixed",
    size: 4,
    seed,
    keepApart: [["s0", "s1"], ["s2", "s3"], ["s4", "s5"]],
    keepTogether: [["s6", "s7"], ["s8", "s9"]],
  });
  assert.equal(r.violations.length, 0, `seed ${seed}: ${r.violations.map((v) => v.message)}`);
  assert.ok(!gOf(r, "s0").includes("s1") && gOf(r, "s6").includes("s7") && gOf(r, "s8").includes("s9"));
}

// Locks hold, even when regenerating, and lock overflow still places everyone.
const locked = makeGroups({ students: st, strategy: "random", size: 4, seed: 5, locks: { s0: 2, s1: 2 } });
assert.ok(locked.groups[2].includes("s0") && locked.groups[2].includes("s1"));
for (let seed = 1; seed <= 6; seed++) {
  const r = makeGroups({ students: st, strategy: "mixed", size: 4, seed, locks: { s0: 0, s1: 0, s2: 0, s3: 0, s4: 0, s5: 0 } });
  assert.ok(["s0", "s1", "s2", "s3", "s4", "s5"].every((id) => r.groups[0].includes(id)));
  assert.deepEqual(flat(r), st.map((s) => s.id).sort());
}
assert.deepEqual(makeGroups({ students: st, size: 4, locks: { s0: 99, zzz: 0 } }).groups.flat().length, 16, "bad locks ignored");

// Impossible constraints are reported, never dropped silently, and never loop.
const three = mk(3);
const imp = makeGroups({ students: three, size: 3, keepApart: [["s0", "s1"]] });
assert.equal(imp.groups.length, 1);
assert.equal(imp.violations.length, 1);
assert.equal(imp.violations[0].type, "apart");
const conflict = makeGroups({ students: mk(4), size: 2, keepApart: [["s0", "s1"]], keepTogether: [["s0", "s1"]] });
assert.ok(conflict.violations.length >= 1);

// Count mode, manual moves, reconcile, check.
assert.equal(makeGroups({ students: mk(10), count: 3 }).groups.length, 3);
const moved = moveStudent([["a", "b"], ["c"]], "a", 1);
assert.deepEqual(moved, [["b"], ["c", "a"]]);
const rec = reconcile([["a", "x"], ["b"]], ["a", "b", "n"]);
assert.deepEqual(rec.missing, ["x"]);
assert.deepEqual(rec.added, ["n"]);
assert.deepEqual(rec.groups.flat().sort(), ["a", "b", "n"]);
assert.equal(checkGroups({ students: mk(2), groups: [["s0", "s1"]], keepApart: [["s0", "s1"]] }).violations.length, 1);

// Seating: unique cells, enough seats, groups sit together in pods.
for (const preset of ["rows", "pairs", "pods", "u"]) {
  for (const n of [1, 2, 7, 18, 31]) {
    const g = makeGroups({ students: mk(n), size: 4, seed: 2 }).groups;
    const layout = layoutFor(preset, n, { cols: 5, podSizes: g.map((x) => x.length) });
    assert.equal(layout.slots.length, n, `${preset} ${n} slots`);
    const cells = new Set(layout.slots.map((s) => `${s.r},${s.c}`));
    assert.equal(cells.size, n, `${preset} ${n} unique cells`);
    assert.ok(layout.slots.every((s) => s.r < layout.rows && s.c < layout.cols), `${preset} ${n} inside grid`);
    const seats = autoSeat(layout, g, []);
    assert.deepEqual(seats.slice().sort(), g.flat().sort(), `${preset} ${n} all seated once`);
  }
}
const podLayout = layoutFor("pods", 8, { podSizes: [4, 4] });
const podSeats = autoSeat(podLayout, [["a", "b", "c", "d"], ["e", "f", "g", "h"]], []);
assert.ok(podLayout.slots.every((s, i) => s.pod === (i < 4 ? 0 : 1)));
assert.deepEqual(podSeats.slice(0, 4), ["a", "b", "c", "d"]);
assert.deepEqual(swapSeats(["a", "b", null], 0, 2), [null, "b", "a"]);
assert.deepEqual(fitSeats(["a", "gone", null], ["a", "b", "c"], 4), ["a", "b", "c", null]);
console.log("group-maker tests passed");

// Saved state: bad input is normalized.
import { defaults, normalizeState } from "./store.js";
const ns = normalizeState({ strategy: "nope", size: 99, locks: { a: -1, b: 2 }, groups: [["a", 1]], keepApart: [["a"], ["a", "b"]], saved: [{ preset: "x" }] });
assert.equal(ns.strategy, "mixed");
assert.equal(ns.size, 8);
assert.deepEqual(ns.locks, { b: 2 });
assert.deepEqual(ns.groups, [["a"]]);
assert.deepEqual(ns.keepApart, [["a", "b"]]);
assert.equal(ns.saved[0].preset, "rows");
assert.deepEqual(normalizeState(null), defaults());
console.log("group-maker state tests passed");
