// The lesson engine: sentences, routes, the student copy, building from sources, revisions, evidence.
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { readSource, readText } from "../../../lp/assets/strategies/curriculum/read-source.js";
import {
  applyPattern,
  buildLesson,
  changes,
  partsOf,
  patternOf,
  regenerate,
  staleScenes,
} from "../../../lp/assets/strategies/lesson/build.js";
import * as E from "../../../lp/assets/strategies/lesson/edit.js";
import {
  codeFor,
  evaluate,
  next,
  resumeRun,
  startRun,
} from "../../../lp/assets/strategies/lesson/engine.js";
import { readCodes, suggest } from "../../../lp/assets/strategies/lesson/evidence.js";
import { lessonFromActivity, reteachLesson } from "../../../lp/assets/strategies/lesson/from.js";
import { solve } from "../../../lp/assets/strategies/lesson/key.js";
import { LEARNERS, unreached, walk } from "../../../lp/assets/strategies/lesson/learners.js";
import { studentPaper, teacherPaper } from "../../../lp/assets/strategies/lesson/paper.js";
import { act, same } from "../../../lp/assets/strategies/lesson/ratio.js";
import { readClaim } from "../../../lp/assets/strategies/lesson/say.js";
import {
  cleanLesson,
  cleanStudent,
  compile,
  problems,
} from "../../../lp/assets/strategies/lesson/schema.js";
import { puddle, SAMPLES, sameTaste } from "./samples.mjs";

const fixture = async (f) =>
  readSource(
    new File([fs.readFileSync(new URL(`../curriculum/fixtures/${f}`, import.meta.url))], f),
  );
const deck = async () => {
  const s = await fixture("ratio-deck.pptx");
  return buildLesson({ parts: partsOf(s), source: s, now: "2026-12-15T00:00:00Z" });
};
const read = (t) => {
  const r = readClaim(t, sameTaste().world);
  return r.ok ? `${r.claim.op} ${r.claim.n.join(",")} ${r.says || "-"}` : r.missing || "refused";
};

test("the model does what the sentence says, in English and Spanish", () => {
  assert.match(read("I add 2 to both parts. It stays the same."), /^add 2,2 same/);
  assert.match(read("I multiply both parts by 3 because it is the same."), /^multiply 3,3 same/);
  assert.match(read("Multiplico los dos por tres."), /^multiply 3,3/);
  assert.match(read("It is not the same when you add 1 to both"), /^add 1,1/);
  assert.equal(read(""), "empty");
  assert.equal(read("I make it taste nice"), "number");
});
test("adding breaks the ratio and multiplying keeps it", () => {
  assert.equal(act({ op: "add", n: [2, 2] }, [2, 3]).same, false);
  assert.equal(act({ op: "multiply", n: [3, 3] }, [2, 3]).same, true);
});
test("every sample runs for every sample learner, and both branches are reached", () => {
  for (const l of SAMPLES()) {
    const s = compile(l);
    assert.deepEqual(problems(l).stop, []);
    for (const w of LEARNERS) assert.equal(walk(w, s, l).finished, true, `${l.id} ${w}`);
  }
  const l = sameTaste();
  assert.deepEqual(unreached(compile(l), l), []);
  const ids = (w) => walk(w, compile(l), l).steps.map((x) => x.id);
  assert.ok(ids("adds").includes("s4-groups") && !ids("adds").includes("s5-stretch"));
  assert.ok(ids("multiplies").includes("s5-stretch") && !ids("multiplies").includes("s4-groups"));
});
test("a teacher's choice wins over a branch, and linear mode has none", () => {
  const l = compile(sameTaste());
  assert.equal(next(l, "s3-claim", "add"), "s4-groups");
  assert.equal(next(l, "s3-claim", "add", { override: "s7-transfer" }), "s7-transfer");
  assert.equal(next({ ...l, mode: "linear" }, "s3-claim", "add"), "s6-explain");
});
test("the student copy holds no teacher field, source text, note or arrangement", async () => {
  for (const l of [await deck(), ...SAMPLES()]) {
    const raw = JSON.stringify(compile(l));
    for (const secret of [
      "teacher",
      '"notes"',
      '"answer"',
      '"bin":',
      "evidence",
      "approv",
      "misconception",
    ])
      assert.ok(!raw.includes(secret), `${l.id}: ${secret}`);
    for (const s of l.scenes)
      for (const k of ["purpose", "notes"])
        if (s.teacher[k]) assert.ok(!raw.includes(s.teacher[k]), `${l.id} ${s.id} ${k}`);
  }
  const s = await fixture("ratio-deck.pptx");
  const notes = s.parts.flatMap((p) => p.notes);
  assert.ok(notes.length, "the fixture deck has speaker notes");
  const raw = JSON.stringify(compile(await deck()));
  for (const n of notes) assert.ok(!raw.includes(n.slice(0, 40)));
});
test("a student copy survives a link, and a tampered one cannot add links or code", () => {
  const s = compile(sameTaste());
  assert.deepEqual(cleanStudent(JSON.parse(JSON.stringify(s))), s);
  assert.deepEqual(cleanStudent(JSON.parse(JSON.stringify(compile(puddle())))), compile(puddle()));
  const bad = JSON.parse(JSON.stringify(s));
  bad.scenes[0] = {
    id: "x",
    kind: "activity",
    href: "https://evil.example/",
    title: "<img onerror=1>",
    prompt: "x",
  };
  bad.scenes[1] = { id: "y", kind: "script", prompt: "x" };
  const out = cleanStudent(bad);
  assert.equal(out.scenes[0].href, "");
  assert.ok(!out.scenes.some((x) => x.kind === "script"));
  for (const href of ["//evil.example", "/\\evil.example", "javascript:alert(1)", "/a/../../b"]) {
    bad.scenes[0].href = href;
    assert.equal(cleanStudent(bad).scenes[0].href, "", href);
  }
  for (const junk of [null, {}, [], "x", { student: true }, { ...s, v: 99 }])
    assert.equal(cleanStudent(junk), null);
});
test("a deck, a document and a map of text each become a lesson that runs", async () => {
  for (const f of ["ratio-deck.pptx", "ratio-lesson.docx"]) {
    const s = await fixture(f);
    const l = buildLesson({ parts: partsOf(s), source: s });
    assert.deepEqual(problems(l), { stop: [], ask: [] }, f);
    assert.equal(l.grade, 6);
    assert.deepEqual(l.world.base, [2, 3]);
    assert.ok(l.scenes.filter((x) => x.teacher.source).length >= 6, "scenes point at their source");
    const exit = l.scenes.at(-1);
    assert.equal(solve(exit), 12);
    assert.ok(same([8, solve(exit)], [2, 3]));
  }
  const steps = readText(
    "Boats\n1. Cut a square of foil\n2. Fold up the four sides\n3. Set the boat on the water",
    { name: "b" },
  );
  const l = buildLesson({ parts: partsOf(steps), source: steps });
  assert.equal(l.scenes[1].kind, "sequence");
  assert.ok(
    problems(l).ask.some((a) => a.code === "needsExample"),
    "a blank is reported, never filled",
  );
});
test("a slide range limits what the lesson can use", async () => {
  const s = await fixture("ratio-deck.pptx");
  assert.deepEqual(
    partsOf(s, [2, 4]).map((p) => p.n),
    [2, 3, 4],
  );
});
test("rebuilding one scene leaves every other scene as it was", async () => {
  let l = await deck();
  l = E.editScene(l, "s2-model", (s) => {
    s.hint = { en: "Mine" };
  });
  l = E.editScene(l, "s1-predict", (s) => {
    s.prompt = { en: "Changed" };
  });
  const out = regenerate(l, "s1-predict");
  assert.notEqual(out.scenes[0].prompt.en, "Changed");
  assert.equal(out.scenes[1].hint.en, "Mine");
  assert.deepEqual(out.scenes.slice(1), l.scenes.slice(1));
});
test("an edit after approval starts a new revision that has to be approved again", async () => {
  let l = await deck();
  assert.equal(E.canShare(l), false);
  for (const k of E.needed(l)) l = E.approve(l, k, true);
  assert.equal(E.canShare(l), true);
  const after = E.editScene(l, "s1-predict", (s) => {
    s.minutes = 9;
  });
  assert.equal(after.rev, l.rev + 1);
  assert.equal(E.canShare(after), false);
  assert.ok(!E.needed(E.dropSpanish(l)).includes("translation"));
});
test("removing, moving and replacing keep a path to the end", async () => {
  const row = { id: "lab:x", u: "/practice/", t: "Reading", min: 5 };
  const base = await deck();
  for (const s of base.scenes) {
    const tries = [
      E.remove(base, s.id),
      E.move(base, s.id, 1),
      E.move(base, s.id, -1),
      E.replaceWithActivity(base, s.id, row),
    ];
    for (const l of tries)
      for (const w of LEARNERS) assert.equal(walk(w, compile(l), l).finished, true, `${s.id} ${w}`);
  }
});
test("a lesson pattern carries to the next lesson and shows what changes", async () => {
  const a = E.remove(await deck(), "s5-stretch");
  const b = buildLesson({
    parts: [
      {
        n: 1,
        label: { en: "Slide 1" },
        title: "Trail mix",
        lines: ["Use 3 cups of raisins for every 4 cups of nuts."],
      },
    ],
    title: "Trail mix",
  });
  const { lesson, fits } = applyPattern(patternOf(a), b);
  assert.ok(fits);
  assert.ok(!lesson.scenes.some((s) => s.role === "stretch"));
  for (const w of LEARNERS) assert.equal(walk(w, compile(lesson), lesson).finished, true);
  assert.match(changes(a, lesson).find((c) => c.what === "model").after, /3 : 4/);
});
test("a changed source names the scenes that used the old lines", async () => {
  const l = await deck();
  const parts = l.teacher.parts.map((p) => ({
    ...p,
    lines: p.lines.map((x) => x.replace("2 cups", "4 cups")),
  }));
  assert.deepEqual(staleScenes(l, l.teacher.parts), []);
  assert.ok(staleScenes(l, parts).length > 0);
});
test("a saved run resumes at its scene; a removed scene sends the student to one that exists", () => {
  const l = compile(sameTaste());
  const run = {
    ...startRun(l),
    at: "s3-claim",
    path: ["s1-predict", "s2-model"],
    answers: { "s1-predict": { done: true } },
  };
  assert.equal(resumeRun(l, run).run.at, "s3-claim");
  const less = { ...l, rev: 2, scenes: l.scenes.filter((s) => s.id !== "s3-claim") };
  assert.deepEqual([resumeRun(less, run).run.at, resumeRun(less, run).changed], ["s2-model", true]);
  assert.equal(resumeRun(l, { id: "other", answers: {} }).run.at, "s1-predict");
});
test("codes add up to counts, and the suggestion states its count", () => {
  const l = compile(sameTaste());
  const run = (tries, done = true) => ({
    answers: Object.fromEntries(
      l.scenes.map((s) => [s.id, { done, tries, open: ["predict", "explain"].includes(s.kind) }]),
    ),
  });
  const good = codeFor(l, run(1));
  const helped = codeFor(l, run(2));
  const stuck = codeFor(l, run(2, false));
  const seen = readCodes(
    l,
    [good, helped, stuck, "nonsense", codeFor({ ...l, rev: 2 }, run(1))].join("\n"),
  );
  assert.deepEqual([seen.used, seen.other, seen.bad], [3, 1, 1]);
  const s = suggest(l, seen);
  assert.deepEqual([s.do, s.n, s.of], ["reteach", 1, 3]);
  assert.equal(suggest(l, readCodes(l, [good, good, good].join("\n"))).do, "extend");
  assert.equal(
    suggest(l, readCodes(l, good)).do,
    "look",
    "one code is not enough to suggest a move",
  );
});
test("reteach uses new numbers, and an activity lesson stops until the blank is written", () => {
  const r = reteachLesson(sameTaste());
  assert.ok(!same(r.world.base, sameTaste().world.base));
  for (const w of LEARNERS) assert.equal(walk(w, compile(r), r).finished, true);
  assert.ok(walk("adds", compile(reteachLesson(puddle())), reteachLesson(puddle())).finished);
  const a = lessonFromActivity({ id: "lab:x", u: "/practice/", t: "Reading", g: [4, 5] });
  assert.equal(E.canShare(a), false);
  assert.equal(walk("adds", compile(a), a).finished, true);
});
test("paper: the key is separate from the student pages and escapes everything", () => {
  const l = sameTaste();
  const T = (k) => k;
  const student = studentPaper(compile(l), "es");
  assert.ok(!student.includes("Who expects adding"));
  assert.match(teacherPaper(l, T), /20 /);
  const x = cleanLesson({ ...l, title: "<script>1</script>" });
  assert.ok(!studentPaper(compile(x)).includes("<script>"));
  assert.ok(!teacherPaper(x, T).includes("<script>"));
});
test("an answer is checked by the ratio, not by a stored key", () => {
  const l = compile(sameTaste());
  const s = l.scenes.at(-1);
  assert.equal(evaluate(l, s, { value: String(solve(s)) }).signal, "right");
  assert.equal(evaluate(l, s, { value: "1" }).done, false);
});
