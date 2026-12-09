// WIDA Practice Tests engine (access-practice-lab/src/wida/engine.js): routing, tiers, estimates, composites.
// Drives a synthetic form shaped like content/wida/<cluster>.json and, when present, every shipped form.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  composites,
  estimateLevel,
  isCorrect,
  levelsFor,
  ratedLevel,
  routedLevel,
  routeFor,
  speakingTasks,
  tierFor,
  writingTasks,
} from "../access-practice-lab/src/wida/engine.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LADDER = { A: [1, 2, 3], B: [2, 3, 4], C: [3, 4, 5] };
const ENTRY = { 1: [1, 2, 3], 2: [2, 3, 4] };
const routed = (d, stages) => {
  const out = [];
  for (let stage = 1; stage <= stages; stage += 1)
    for (const level of stage <= 2 ? ["entry"] : ["A", "B", "C"]) {
      const lv = level === "entry" ? ENTRY[stage] : LADDER[level];
      out.push({
        id: `${d}${stage}${level}`,
        stage,
        level,
        standard: "SIL",
        items: lv.map((t, k) => ({
          id: `${d}${stage}${level}-${k}`,
          type: "mc",
          targetLevel: t,
          answer: "a",
          options: [{ id: "a" }, { id: "b" }, { id: "c" }],
        })),
      });
    }
  return out;
};
const task = (id, level) => ({ id, level });
const form = {
  listening: { folders: routed("l", 8) },
  reading: { folders: routed("r", 10) },
  speaking: {
    folders: [1, 2, 3].map((n) => ({
      id: `s${n}`,
      tasks: [task(`s${n}-1`, "pl1"), task(`s${n}-3`, "pl3"), task(`s${n}-5`, "pl5")],
    })),
  },
  writing: { tierA: [{ id: "wa1" }, { id: "wa2" }], tierBC: [{ id: "wb1" }, { id: "wb2" }] },
};
/** Answer everything the route offers until it stops growing. `right(item, folder)` decides each answer. */
function run(f, domain, right) {
  const a = {};
  for (let guard = 0; guard < 20; guard += 1) {
    const r = routeFor(f, domain, a);
    let added = false;
    for (const fo of r.folders)
      for (const it of fo.items)
        if (a[it.id] == null) {
          a[it.id] = right(it, fo) ? it.answer : it.options.find((o) => o.id !== it.answer).id;
          added = true;
        }
    if (!added) return { answers: a, route: routeFor(f, domain, a) };
  }
  throw new Error("route never settled");
}

// Nothing answered: only the first entry folder.
let r = routeFor(form, "listening", {});
assert.deepEqual(
  r.folders.map((f) => f.id),
  ["l1entry"],
);
assert.equal(r.complete, false);

// Strong student: all right -> C folders from stage 3, 8 folders (24 items), high estimate.
const strong = run(form, "listening", () => true);
assert.equal(strong.route.complete, true);
assert.equal(strong.route.folders.length, 8);
assert.ok(
  strong.route.folders.slice(4).every((f) => f.level === "C") &&
    strong.route.folders[2].level !== "A",
  strong.route.folders.map((f) => f.level).join(),
);
const strongLevel = routedLevel(form, "listening", strong.answers);
assert.ok(strongLevel >= 5, `all right should estimate >= 5, got ${strongLevel}`);

// Weak student: all wrong -> A folders and the early stop after stage 6 (18 items Listening, 24 Reading).
const weak = run(form, "listening", () => false);
assert.equal(weak.route.stopped, true);
assert.equal(weak.route.folders.length, 6);
assert.ok(weak.route.folders.slice(2).every((f) => f.level === "A"));
assert.equal(run(form, "reading", () => false).route.folders.length, 8);
assert.equal(run(form, "reading", () => true).route.folders.length, 10);
const weakLevel = routedLevel(form, "listening", weak.answers);
assert.ok(weakLevel <= 2, `all wrong should estimate <= 2, got ${weakLevel}`);

// Middle student (right only on items at PL 3 or below) lands in B folders.
const mid = run(form, "reading", (it) => it.targetLevel <= 3);
assert.ok(
  mid.route.folders.slice(3).some((f) => f.level === "B"),
  mid.route.folders.map((f) => f.level).join(),
);

// Answers off the route never count.
const off = { ...weak.answers, "l3C-0": "a", "l3C-1": "a", "l3C-2": "a" };
assert.equal(routedLevel(form, "listening", off), weakLevel);

// Estimates stay on the 1.0-6.0 scale and grow with right answers.
assert.equal(estimateLevel([]), null);
const e1 = estimateLevel([
  { level: 3, right: false },
  { level: 3, right: false },
]);
const e2 = estimateLevel([
  { level: 3, right: true },
  { level: 3, right: false },
]);
const e3 = estimateLevel([
  { level: 3, right: true },
  { level: 3, right: true },
]);
assert.ok(e1 < e2 && e2 < e3 && e1 >= 1 && e3 <= 6);

assert.equal(isCorrect({ answer: "b" }, "b"), true);
assert.equal(isCorrect({ answer: "b" }, "a"), false);

// Tier: Pre-A when both below 2.0, B/C above 3.0 (comprehension-weighted), override wins, no data = B/C.
assert.equal(tierFor({ listening: 1.5, reading: 1.8 }), "preA");
assert.equal(tierFor({ listening: 2, reading: 2.5 }), "A");
assert.equal(tierFor({ listening: 2, reading: 4 }), "BC");
assert.equal(tierFor({ listening: 3, reading: 3 }), "A");
assert.equal(tierFor({ listening: 5, reading: 5 }, "A"), "A");
assert.equal(tierFor({}), "BC");
assert.deepEqual(
  speakingTasks(form, "preA").map((x) => x.task.level),
  ["pl1", "pl1", "pl1"],
);
assert.deepEqual(
  speakingTasks(form, "A").map((x) => x.task.level),
  ["pl1", "pl3", "pl1", "pl3", "pl1", "pl3"],
);
assert.deepEqual(
  speakingTasks(form, "BC").map((x) => x.task.level),
  ["pl3", "pl5", "pl3", "pl5", "pl3", "pl5"],
);
assert.deepEqual(
  writingTasks(form, "A").map((t) => t.id),
  ["wa1", "wa2"],
);
assert.deepEqual(
  writingTasks(form, "preA").map((t) => t.id),
  ["wa1", "wa2"],
);

// Rated domains: mean of ratings, Tier A capped at 4.
assert.equal(ratedLevel({ a: 5, b: 6 }, ["a", "b"], "A"), 4);
assert.equal(ratedLevel({ a: 3, b: 4 }, ["a", "b"], "BC"), 3.5);
assert.equal(ratedLevel({}, ["a"], "BC"), null);

// Composites use the published weights and need every domain.
const c = composites({ listening: 4, speaking: 3, reading: 5, writing: 2 });
assert.equal(c.oral, 3.5);
assert.equal(c.literacy, 3.5);
assert.equal(c.comprehension, 4.7);
assert.equal(c.overall, 3.5);
assert.equal(composites({ listening: 4 }).overall, undefined);

// levelsFor: a routed domain reports only once marked done.
const rec = { domains: { listening: { answers: strong.answers, done: false } } };
assert.equal(levelsFor(form, rec).listening, undefined);
rec.domains.listening.done = true;
assert.equal(levelsFor(form, rec).listening, strongLevel);

// Every shipped form routes end to end for a strong and a weak student.
let shipped = 0;
for (const cluster of ["1", "2-3", "4-5", "6-8"]) {
  const dir = join(ROOT, "access-practice-lab", "content", "wida", cluster);
  const f = {};
  for (const d of ["listening", "reading"]) {
    const file = join(dir, `${d}.json`);
    if (existsSync(file)) f[d] = JSON.parse(readFileSync(file, "utf8"));
  }
  for (const domain of Object.keys(f)) {
    const hi = run(f, domain, () => true).route;
    const lo = run(f, domain, () => false).route;
    assert.equal(hi.complete && lo.complete, true, `${cluster} ${domain} route did not complete`);
    assert.equal(
      hi.folders.length,
      domain === "listening" ? 8 : 10,
      `${cluster} ${domain} strong route length`,
    );
    assert.ok(lo.stopped, `${cluster} ${domain} weak route should stop early`);
    shipped += 1;
  }
}
console.log(`wida-practice engine: ok (${shipped} shipped domain(s) routed)`);

// Voice casting: one steady voice per speaker, child voices for students, distinct voices in a script.
const { castLines, SPEAKING_CAST } = await import("../access-practice-lab/src/wida/voices.js");
const cast = castLines([
  "Teacher: Sit down.",
  "Girl: Okay.",
  "Boy: Me too.",
  "Mr. Lee: Hello.",
  "Girl: Bye.",
]);
assert.equal(cast[1].voice, "Ivy");
assert.equal(cast[2].voice, "Justin");
assert.equal(cast[1].voice, cast[4].voice, "a speaker keeps one voice");
assert.notEqual(cast[0].voice, cast[3].voice, "two adults get different voices");
assert.ok(
  cast.every((l) => l.device.pitch >= 0.85 && l.device.pitch <= 1.12),
  "no cartoon pitch on the device fallback",
);
const sp = castLines(
  ["Narrator: Welcome.", "Teacher: What do you see?", "Student: I see a park."],
  { fixed: SPEAKING_CAST },
);
assert.deepEqual(
  sp.map((l) => l.voice),
  ["Matthew", "Matthew", "Ivy"],
);
console.log("wida-practice voices: ok");
