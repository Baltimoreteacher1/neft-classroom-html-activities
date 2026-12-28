#!/usr/bin/env node
// Behaviour of the unit Skill Review: what it asks, what it recommends and why,
// what counts as independent, what is saved, and that the pages can reach it.
import assert from "node:assert/strict";
import { OUTPUT, render } from "../scripts/generate-review-lessons.mjs";
import { loadUnit, make, pagePath, readRoot, UNITS } from "./lib/review-page-loader.mjs";

const BASE = "/curriculum/review-expeditions/skill-review/";
const manifest = JSON.parse(readRoot("data/curriculum-manifest.json"));

assert.equal(readRoot(OUTPUT), render(), "lessons.js is stale: run generate-review-lessons.mjs");
for (const [, href] of readRoot(OUTPUT).matchAll(/"(\/[^"]*)"/g))
  assert.doesNotMatch(href, /teacher|answer-key|answers/i, `teacher link in student data: ${href}`);

let examples = 0;
for (const u of UNITS) {
  const html = readRoot(pagePath(u));
  const order = ["lessons.js", "logic.js", "runner.js", "ui.js"].map((f) =>
    html.indexOf(`src="${BASE}${f}"`),
  );
  assert.ok(
    order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])),
    `unit ${u} does not load the Skill Review scripts in order`,
  );

  const ctx = loadUnit(u, { externals: true });
  const R = ctx.RX.Review;
  const lessons = manifest.lessons.filter((l) => l.unit === u).map((l) => l.id);
  const cat = R.catalog(u);
  for (const id of lessons) assert.ok(cat[id]?.length, `lesson ${id} has no review item`);
  for (const key of Object.values(cat).flat()) {
    assert.doesNotMatch(key, /^u3b_/, "test-question versions must stay out of review");
    assert.notEqual(make(ctx, key, 1).type, "cr", `${key} needs a person to score it`);
  }

  // Practice: a generator used twice must not show the same question again.
  for (const [lesson, keys] of Object.entries(cat)) {
    for (let seed = 1; seed <= 10; seed++) {
      const shown = R.practiceItems(keys, seed, false).map(
        (x) => `${x.key} ${make(ctx, x.key, x.seed).prompt}`,
      );
      assert.equal(new Set(shown).size, shown.length, `lesson ${lesson} repeats a question`);
    }
  }

  // Quick check: one first question per part of the unit, from the lesson it names.
  for (let seed = 1; seed <= 20; seed++) {
    const plan = R.checkPlan(lessons, cat, seed);
    assert.equal(plan.length, Math.min(8, lessons.length));
    assert.equal(new Set(plan.map((e) => e.lesson)).size, plan.length);
    for (const e of plan) {
      assert.ok(cat[e.lesson].includes(e.key) && cat[e.lesson].includes(e.followKey));
      if (cat[e.lesson].length > 1) assert.notEqual(e.key, e.followKey);
    }
  }

  // Mixed set: no repeats, weak lessons are always in it.
  const weak = lessons.slice(-2);
  const mixed = R.rehearsalPlan(lessons, cat, 7, weak);
  assert.equal(mixed.length, 10);
  assert.equal(new Set(mixed.map((x) => x.key)).size, mixed.length);
  for (const id of weak) assert.ok(mixed.some((x) => x.lesson === id));

  // A worked example never repeats the question it sits beside.
  const face = (q) => `${q.prompt} ${q.work || ""} ${q.template || ""}`.replace(/<[^>]+>/g, " ");
  for (const key of Object.values(cat).flat()) {
    const ex = R.example(key, 11, false);
    if (!ex) continue;
    examples++;
    assert.notEqual(face(ex), face(make(ctx, key, 11)), `${key}: example repeats the question`);
  }
}
assert.ok(examples > 300, "most items should offer a worked example");

const store = new Map();
const ctx = loadUnit(6, { externals: true, storage: store });
const R = ctx.RX.Review;
const storage = ctx.localStorage;

// One miss followed by a right answer is not reported like two misses.
const rec = R.recommend(
  ["6-1", "6-2", "6-3", "6-4"],
  [
    { lesson: "6-1", first: false, follow: true },
    { lesson: "6-2", first: false, follow: false },
    { lesson: "6-3", first: true, follow: null },
  ],
);
assert.equal(rec.rows.map((x) => x.status).join(), "again,practice,ok,unchecked");
assert.equal(rec.next.map((x) => x.lesson).join(), "6-2,6-1");
assert.ok(rec.rows.every((x) => x.reason && !/master/i.test(x.reason)));

// A typed mixed number is read as its value, not as joined digits.
assert.equal(R.readMixed("2 1/2"), "5/2");
assert.equal(R.readMixed("-1 1/4"), "-5/4");
for (const same of ["3/4", "12", "2.5", "2 1/0", "1 2", "", "two 1/2"])
  assert.equal(R.readMixed(same), same);
assert.equal(JSON.stringify(R.readMixed(["1 1/2", "7"])), '["3/2","7"]');
assert.equal(
  JSON.stringify(R.readMixed({ mistake: 2, fix: "14 1/2" })),
  '{"mistake":2,"fix":"29/2"}',
);
assert.equal(ctx.RX.parseNum(R.readMixed("14 1/2")), 14.5);

// Targeted Support must still give one question with no hint up front.
assert.equal([0, 1, 2].map((i) => R.hintFirst("support", i, 0)).join(), "true,true,false");
assert.equal([0, 1, 2].map((i) => R.hintFirst("core", i, 0)).join(), "false,false,false");

// Dates are the student's own day, not UTC's.
assert.equal(R.today(new Date(2026, 11, 23, 23, 30)), "2026-12-23");

// "On your own" means no help of any kind.
const clean = { correct: true, tries: 1, hinted: false, sawExample: false };
assert.equal(R.onOwn(clean), true);
for (const help of [{ correct: false }, { tries: 2 }, { hinted: true }, { sawExample: true }])
  assert.equal(R.onOwn({ ...clean, ...help }), false);

// Saved state: round trip, damaged data, clear. The adventure's save is only read.
const data = R.load(storage, 6);
data.pathway = "challenge";
assert.equal(R.save(storage, 6, data), true);
assert.equal(R.load(storage, 6).pathway, "challenge");
store.set(R.storageKey(6), "{not json");
assert.equal(R.load(storage, 6).pathway, null);
R.clear(storage, 6);
assert.equal(store.has(R.storageKey(6)), false);
const game = JSON.stringify({ settings: { level: 0 }, current: { zone: "intake" } });
store.set(ctx.RX.UNIT.saveKey, game);
assert.equal(R.defaultPathway(storage, ctx.RX.UNIT.saveKey), "support");
assert.equal(R.defaultPathway(storage, "missing"), "core");
assert.equal(store.get(ctx.RX.UNIT.saveKey), game);
assert.equal([...store.keys()].join(), ctx.RX.UNIT.saveKey);

console.log(`PASS unit-review-logic: units 2-9, ${examples} items with a worked example`);
