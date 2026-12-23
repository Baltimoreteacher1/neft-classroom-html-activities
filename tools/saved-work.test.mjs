// The reader for saved work (assets/my-progress/saved-work*.js, lesson-resume.js) and the lesson map it uses.
//   node tools/saved-work.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
import { LESSON_MAP, lessonMapOutput } from "../scripts/generate-lesson-paths.mjs";
import { REPO_ROOT } from "./lib/curriculum-source.mjs";

const src = (p) => readFileSync(join(REPO_ROOT, p), "utf8");
const win = {};
const context = createContext({ window: win, console });
win.window = win;
for (const f of [
  "progress-stores",
  "progress-sections",
  "saved-work",
  "saved-work-view",
  "lesson-resume",
  "lesson-map",
])
  runInContext(src(`assets/my-progress/${f}.js`), context);
const { NTSavedWork: W, NTSavedWorkView: View, NTLessonResume: R, NTLessonMap: map } = win;

/* ---- the lesson map ---------------------------------------------------------------------------- */
assert.equal(
  src(LESSON_MAP),
  lessonMapOutput(),
  "stale: run node scripts/generate-lesson-paths.mjs",
);
const lessons = Object.values(map.lessons);
const count = (key) => lessons.filter((l) => l[key]).length;
assert.equal(map.order.length, 72);
assert.ok(
  Object.values(map.lessons).every((l) => l.unit >= 2 && l.unit <= 9),
  "Units 1 and 10 are held",
);
assert.equal(map.lessons["9-4"].nx, undefined, "nothing points past Unit 9");
assert.deepEqual(
  ["st", "ms", "game", "lab", "books", "ch"].map(count),
  [72, 72, 72, 72, 66, 70],
  "studio, Math Studio, game, lab, story and chapter coverage",
);
for (const id of map.order) {
  const l = map.lessons[id];
  assert.equal(
    Boolean(l.rv),
    l.unit >= 2 && l.unit <= 9,
    `${id}: unit review only where one exists`,
  );
  if (l.pre)
    assert.ok(map.order.indexOf(l.pre) < map.order.indexOf(id), `${id}: prerequisite is earlier`);
}
const onDisk = (href) => {
  const p = href.split(/[?#]/)[0].slice(1);
  return existsSync(join(REPO_ROOT, p.endsWith("/") ? `${p}index.html` : p));
};
for (const group of ["labs", "games", "books", "lumen"])
  for (const [key, entry] of Object.entries(map[group]))
    assert.ok(onDisk(entry.href), `${group} ${key}: ${entry.href}`);

/* ---- reading ----------------------------------------------------------------------------------- */
function storage(data) {
  const keys = Object.keys(data);
  const refuse = () => assert.fail("the reader must never write");
  return {
    getItem: (k) => (k in data ? JSON.stringify(data[k]) : null),
    key: (i) => keys[i] ?? null,
    length: keys.length,
    setItem: refuse,
    removeItem: refuse,
    clear: refuse,
  };
}
const id = "3-3";
const lesson = map.lessons[id];
const labKey = `eduwonderlab:learning-lab:v1:${lesson.lab}`;
const gameKey = `ewl-universe:v1:game:${lesson.game}`;
const ms = (over) => ({
  version: 1,
  lessonId: id,
  updatedAt: 50,
  visited: ["understand"],
  explore: {},
  reflect: { items: {} },
  practice: { items: {} },
  ...over,
});
const passport = (p) => ({ v: 1, lessons: { [id]: { p, c: [0, 0] } } });

const openedOnly = storage({
  [`rma_${id}`]: { phases: [{ status: "active" }], responses: {}, totalAttempts: 0 },
  [`ewl:math-studio:v1:${id}`]: ms(),
  [lesson.sk[0]]: { solved1: {}, stats: { tries: 0, first: 0, hints: 0 } },
  [labKey]: {
    practice: { "core-3-3-choice-0": { attempts: 0 } },
    summary: { started: false, done: 0, total: 6 },
  },
  [gameKey]: { evidence: { events: [] } },
  [`ewl_axiom_${lesson.books[0]}_page`]: 0,
});
assert.deepEqual([...W.forLesson(openedOnly, map, id)], [], "opening pages is not work");
assert.equal(View.read(openedOnly).steps.length, 0);
assert.equal(R.nextStep(map, id, [], {}).href, `/lessons/${id}/?student=1`);

const item = (result, hints = 0) => ({ attempts: 1, hints, result });
const studied = storage({
  [`ewl:math-studio:v1:${id}`]: ms({
    visited: ["understand", "practice"],
    practice: {
      items: {
        a: item("independent"),
        b: item("independent"),
        c: item("supported", 1),
        d: item("supported"),
        e: item("revealed"),
      },
    },
  }),
});
const [studio] = W.forLesson(studied, map, id);
assert.deepEqual(
  [studio.tried, studio.first, studio.helped, studio.hints, studio.finished],
  [5, 2, 3, 1, false],
);
const steps = View.read(studied).steps;
assert.deepEqual([...steps.map((s) => s.type)], ["continue", "model", steps[2].type]);
assert.match(steps[1].why[0], /3 of 5 questions/);
assert.ok(["prerequisite", "previous-unit"].includes(steps[2].type));

const solved = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`q${i}`, true]));
const practising = storage({
  [`${lesson.sk[0]}_p1`]: {
    solved1: { ...solved(4), entry_1: true },
    stats: { tries: 6, first: 3, hints: 2 },
  },
  neft_studio_passport_v1: passport([4, 12]),
});
const [studio2] = W.forLesson(practising, map, id);
assert.deepEqual(
  [studio2.kind, studio2.done, studio2.total, studio2.first, studio2.helped, studio2.hints],
  ["practice", 4, 12, 3, 1, 2],
);
const resume = R.nextStep(map, id, W.forLesson(practising, map, id), {});
assert.equal(resume.href, lesson.st[0]);
assert.match(resume.why[0], /4 of 12 done/);

/* what a student did not do is never counted: a visit, a hinted answer, a second version, one exit item */
const surfacesOf = (data) => W.forLesson(storage(data), map, id);
const msKey = `ewl:math-studio:v1:${id}`;
assert.equal(
  surfacesOf({ [msKey]: ms({ visited: ["properties", "practice", "apply"] }) }).length,
  0,
  "the studio saves a visit by itself; a visit is not work",
);
for (const over of [
  { understand: { answer: "Three parts to two" } },
  { apply: { responses: { a: "I compared the two mixes" } } },
  { apply: { checks: { guide: { val: "4", correct: false } } } },
  { explore: { checks: { x: { attempts: 1, result: "independent" } } } },
])
  assert.equal(surfacesOf({ [msKey]: ms(over) })[0]?.kind, "studio", JSON.stringify(over));
assert.ok(lesson.rf > 1, "3-3 asks more than one exit question");
const exitItems = (n) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`exit${i}`, { result: "independent" }]));
assert.equal(surfacesOf({ [msKey]: ms({ reflect: { items: exitItems(1) } }) })[0].finished, false);
assert.equal(
  surfacesOf({ [msKey]: ms({ reflect: { items: exitItems(lesson.rf) } }) })[0].finished,
  true,
);
const [hinted] = surfacesOf({
  [lesson.sk[0]]: {
    solved1: solved(3),
    att: { q0: 1 },
    hints: { q1: 2 },
    stats: { tries: 3, first: 2, hints: 2 },
  },
});
assert.deepEqual([hinted.first, hinted.helped], [1, 2], "a hinted answer is not a first try");
const [versions] = surfacesOf({
  [lesson.sk[0]]: { solved1: solved(12), stats: { tries: 12, first: 12, hints: 0 } },
  [`${lesson.sk[0]}_p1`]: { solved1: solved(1), stats: { tries: 1, first: 1, hints: 0 } },
  neft_studio_passport_v1: passport([1, 12]),
});
assert.deepEqual(
  [versions.done, versions.first, versions.finished],
  [12, 12, true],
  "the support version does not undo a finished studio",
);
const [missed] = surfacesOf({
  [lesson.sk[0]]: { solved1: {}, stats: { tries: 1, first: 0, hints: 0 } },
});
assert.deepEqual([...W.progress(missed)], ["", ""], "a missed question is not reported as solved");
assert.equal(W.finishedLabel({ kind: "game" })[0], "Level finished");

const unit4 = map.lessons["4-2"];
const [hand] = W.forLesson(
  storage({ [unit4.sk[0]]: { solved1: solved(2), solved2: {} } }),
  map,
  "4-2",
);
assert.deepEqual(
  [hand.done, hand.first, hand.hints],
  [2, null, null],
  "Unit 4 saves no misses or hints",
);

const lab = storage({
  [labKey]: {
    practice: {
      "core-3-3-choice-0": { attempts: 1, correct: true, hints: 0 },
      "core-3-3-choice-1": { attempts: 2, correct: true, hints: 0 },
      "core-3-4-choice-0": { attempts: 1, correct: true, hints: 1 },
      "core-3-4-choice-1": { attempts: 1, correct: false, hints: 0 },
      "core-3-3-reveal-fresh-check": { attempts: 3 },
    },
    summary: { started: true, done: 2, total: 6, savedAt: 9 },
  },
});
const [found] = W.forLesson(lab, map, id);
assert.deepEqual([found.tried, found.first, found.helped, found.hints], [4, 1, 2, 1]);
assert.ok(found.shared.includes("3-4"), "a shared lab says which lessons it covers");
assert.equal(W.all(lab, map).length, 1, "a shared lab is listed once");

const played = storage({
  [gameKey]: {
    evidence: {
      events: [
        { lesson: id, level: "x", strand: "accuracy", ok: true, support: "" },
        { lesson: id, level: "x", strand: "accuracy", ok: true, support: "hint" },
        { lesson: id, level: "x", strand: "completion", ok: true },
        { lesson: "9-9", level: "y", strand: "accuracy", ok: false },
      ],
    },
  },
});
const [game] = W.forLesson(played, map, id);
assert.deepEqual([game.tried, game.first, game.helped, game.finished], [2, null, null, true]);

/* ---- one next step ------------------------------------------------------------------------------ */
const next = (lessonId, surfaces, marks = {}) => R.nextStep(map, lessonId, surfaces, marks).href;
const fin = (kind) => ({ kind, finished: true, at: 0, shared: [] });
assert.equal(next(id, [fin("studio")]), lesson.st[0]);
assert.equal(next(id, [fin("lesson")]), `/math/studio/${id}/`);
assert.equal(next(id, [fin("studio"), fin("practice")]), `/lessons/${id}/#reflect`);
const last = map.order.filter((x) => map.lessons[x].unit === 3).at(-1);
assert.equal(next(last, [fin("lesson"), fin("studio"), fin("practice")]), map.lessons[last].rv);
assert.equal(
  next("9-4", [fin("lesson"), fin("studio"), fin("practice")]),
  map.lessons["9-4"].rv,
  "the last open lesson goes to its unit review",
);
assert.equal(next(id, [], { notes: true }), `/math/studio/${id}/`);
assert.equal(next(id, [], { notes: true, lab: true, check: true }), "/math/lesson-path/3-4/");
assert.match(
  R.nextStep(map, id, [], { lab: true }).why[0],
  /marked that step/,
  "a mark is not a finish",
);

// One continue rule: the lesson path and My Progress agree, and an old lab never hides current practice.
const fake = (lesson, kind, more = {}) => ({
  kind,
  lesson,
  href: `/${kind}/${lesson}/`,
  title: "",
  shared: [],
  finished: false,
  at: 0,
  done: 0,
  total: 6,
  tried: 1,
  first: 0,
  helped: 1,
  hints: 0,
  ...more,
});
const none = () => ({});
const first = (surfaces) =>
  View.recommend(map, surfaces, none).find((x) => x.type === "continue")?.href;
const same = [fake("3-3", "practice"), fake("3-3", "lab", { at: 5 })];
assert.equal(first(same), "/practice/3-3/");
assert.equal(R.nextStep(map, "3-3", same, {}).href, "/practice/3-3/");
assert.equal(first([fake("2-1", "lab", { at: 9 }), fake("3-3", "practice")]), "/practice/3-3/");
assert.equal(
  first([fake("2-1", "studio", { at: 9 }), fake("3-3", "studio", { at: 1 })]),
  "/studio/2-1/",
);

// A skipped MSTAR Review (optional) does not hold a finished lesson open.
const phase = (name, status) => ({ name, status });
const mstar = new Map([
  [
    "rma_3-3",
    JSON.stringify({
      totalAttempts: 4,
      responses: {},
      lastSavedAt: 1,
      phases: [
        phase("A", "completed"),
        phase("B", "completed"),
        phase("MSTAR Review", "available"),
      ],
    }),
  ],
]);
const store = {
  getItem: (k) => mstar.get(k) ?? null,
  key: (i) => [...mstar.keys()][i] ?? null,
  length: 1,
};
const [lessonRecord] = W.forLesson(store, map, "3-3");
assert.equal(lessonRecord.finished, true);
assert.equal(lessonRecord.total, 2);

// An old dated lesson must not outrank later practice, which saves no date.
assert.equal(first([fake("2-1", "lesson", { at: 9 }), fake("3-3", "practice")]), "/practice/3-3/");
assert.equal(first([fake("5-1", "lesson", { at: 9 }), fake("3-3", "practice")]), "/lesson/5-1/");

// Links that are built while the page runs resolve on disk too, for every lesson.
const built = new Set();
const full = { finished: true, tried: 4, first: 4, helped: 0 };
for (const id of map.order) {
  const states = [
    [[], {}],
    [[], { curious: true }],
    [[], { notes: true }],
    [[], { lab: true }],
    [[], { curious: true, notes: true, lab: true, check: true }],
    ...["lesson", "studio", "practice", "challenge"].map((kind) => [[fake(id, kind, full)], {}]),
  ];
  for (const [surfaces, marks] of states) built.add(R.nextStep(map, id, surfaces, marks).href);
  const seeded = [
    [fake(id, "studio", { finished: true, tried: 4, first: 1, helped: 3 })],
    [fake(id, "lab", { finished: true, tried: 5, first: 4, helped: 1, hints: 1 })],
    [fake(id, "practice", { finished: true, tried: 5, first: 4, helped: 1 })],
  ];
  for (const surfaces of seeded)
    for (const step of View.recommend(map, surfaces, none))
      if (step.type !== "continue") built.add(step.href);
}
for (const href of built) assert.ok(onDisk(href), `runtime link has no file: ${href}`);
assert.ok(built.size > 250, `only ${built.size} runtime links were checked`);

console.log("saved-work: map and reader checks passed.");
