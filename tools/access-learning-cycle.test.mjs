#!/usr/bin/env node
// The Language Page Learning Cycle: content gate plus the rules of the feedback, support, evidence, storage, export
// and research tools. Browser behaviour is tools/access-learning-cycle-e2e.mjs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  interpretations,
  plainProgress,
  summarize,
} from "../access-practice-lab/src/cycle/evidence.js";
import { analyzeProduction, compareAttempts } from "../access-practice-lab/src/cycle/feedback.js";
import {
  hasMath,
  mathForm,
  misconceptionIn,
  responseLanguage,
} from "../access-practice-lab/src/cycle/match.js";
import {
  ACCESS_SUPPORTS,
  LESSON_IDS,
  produceTasks,
} from "../access-practice-lab/src/cycle/model.js";
import { areaValues, fairness, trialTime } from "../access-practice-lab/src/cycle/sim.js";
import {
  addDraft,
  addEvent,
  CYCLE_KEY,
  cleanAlias,
  deleteLesson,
  exportEvidence,
  lessonRecord,
  loadCycle,
  parseEvidence,
  recordAttempt,
  saveCycle,
} from "../access-practice-lab/src/cycle/store.js";
import {
  askForHelp,
  classifyOutcome,
  keptAccess,
  observations,
  recommendLevel,
} from "../access-practice-lab/src/cycle/support.js";
import { groupByNeed } from "../access-practice-lab/src/cycle/ui/coteach.js";
import { replay } from "../access-practice-lab/src/cycle/ui/demo.js";
import { familyResource, planResource } from "../access-practice-lab/src/cycle/ui/export.js";
import { LEDGER_KEY } from "../access-practice-lab/src/lang/ledger.js";
import { docxBytes } from "../access-practice-lab/src/mls/export/docx.js";
import { exportCode, importCode } from "../access-practice-lab/src/store.js";
import { alignmentCheck } from "./cycle/alignment.mjs";
import { summaryCsv } from "./cycle/analyze-export.mjs";
import { agreement, parseCsv } from "./cycle/irr.mjs";
import { PROFILES, runFixtures, runProfile } from "./cycle/profiles.mjs";
import { context, loadLesson, loadTeacher, validateAll } from "./cycle/validate.mjs";

const math = loadLesson("m6-equivalent-expressions");
const memory = () => {
  const m = new Map();
  return { read: (k) => m.get(k) ?? null, write: (k, v) => (m.set(k, v), true), m };
};

test("content gate: every lesson, teacher record, source and synthetic profile passes", async () => {
  const { errors } = await validateAll();
  assert.deepEqual(errors, []);
});

test("content gate catches broken alignment (negative controls)", async () => {
  const ctx = await context(math);
  const broken = (change) => {
    const copy = structuredClone(math);
    change(copy);
    return alignmentCheck(copy, ctx).errors.join("\n");
  };
  assert.match(
    broken((l) => (l.eld.expectations = ["ELD-SC.6-8.Explain.Expressive"])),
    /not from ELD-MA/,
  );
  assert.match(
    broken((l) => (l.eld.expectations = ["ELD-MA.6-8.Narrate.Expressive"])),
    /no grades 6-8 Language Expectation/,
  );
  assert.match(
    broken((l) => (l.contentStandards[0].code = "6.ZZ.9")),
    /not in data\/ccss-standards/,
  );
  assert.match(
    broken((l) => (l.curriculum.lesson.title = "Another lesson")),
    /differs from the config/,
  );
  assert.match(
    broken((l) => (l.stages.independent.task.frames.substantial = ["___ because ___."])),
    /independent task offers language supports/,
  );
  assert.match(
    broken(
      (l) =>
        (l.stages.express.task.frames.light = [
          "They are equivalent because the distributive property multiplies both terms into 3x and 6.",
        ]),
    ),
    /has no blank/,
  );
  assert.match(
    broken((l) => delete l.stages.express.task.prompt.es),
    /has no Spanish/,
  );
  assert.match(
    broken(
      (l) =>
        (l.stages.transfer = structuredClone({
          ...l.stages.transfer,
          prompt: l.stages.express.task.prompt,
          task: l.stages.express.task,
        })),
    ),
    /repeats an earlier task/,
  );
  assert.match(
    broken((l) => l.supports.find((s) => s.id === "frames").levels.push("independent")),
    /offered on independent work/,
  );
  assert.match(
    broken((l) => (l.supports = l.supports.filter((s) => s.id !== "read-aloud"))),
    /access support read-aloud is missing/,
  );
  assert.match(
    broken((l) => (l.expected = [])),
    /teacher-only field/,
  );
});

test("every authored strong answer is recognised and no weak one passes", () => {
  const { failures, count } = runFixtures();
  assert.deepEqual(failures, []);
  // Twelve tasks, each with at least one strong and one weak answer.
  assert.ok(count >= 34, `only ${count} fixtures`);
});

test("mathematics matching treats equivalent notations alike and different numbers apart", () => {
  assert.equal(mathForm("3 times (x + 2)"), "3(x+2)");
  assert.ok(hasMath("I get 3 × x and then 6.", "3x"));
  assert.ok(hasMath("so it is 6.", "6"));
  assert.ok(!hasMath("that is 16 or 6.5", "6"));
  assert.ok(!hasMath("13x", "3x"));
});

test("a rejected idea is not counted as a misconception", () => {
  const rule = math.stages.express.task.misconceptions[0].signal;
  assert.ok(misconceptionIn("3(x+2) is equivalent to 3x + 2.", rule));
  assert.equal(misconceptionIn("3x + 2 is not equivalent to 3(x+2).", rule), "");
});

test("feedback separates content from language and offers one next step", () => {
  const task = math.stages.express.task;
  const first = analyzeProduction({
    task,
    lesson: math,
    text: "3x + 6 is same.",
    level: "substantial",
  });
  assert.equal(first.contentOk, true);
  assert.equal(first.reasoningOk, false);
  assert.equal(first.next.dimension, "reasoning");
  assert.ok(first.next.frame, "substantial help includes a frame");
  const light = analyzeProduction({ task, lesson: math, text: "3x + 6 is same.", level: "light" });
  assert.equal(light.next.frame, null);
  const alone = analyzeProduction({
    task,
    lesson: math,
    text: "3x + 6 is same.",
    level: "independent",
  });
  assert.equal(alone.next.frame, null);
  assert.equal(alone.next.bank, null);
  const better = analyzeProduction({
    task,
    lesson: math,
    text: "3(x + 2) and 3x + 6 are equivalent because the distributive property multiplies 3 by x and 3 by 2.",
    level: "substantial",
  });
  assert.ok(compareAttempts(first, better).gained.includes("reasoning"));
  for (const value of Object.values(better.dims))
    assert.ok(["met", "not-yet", "not-checked"].includes(value.status));
  assert.equal(better.score, undefined);
});

test("spoken and Spanish responses are never marked down for English grammar", () => {
  const task = math.stages.express.task;
  const spoken = analyzeProduction({
    task,
    lesson: math,
    text: "he don't know it but they is equivalent because each group",
    level: "light",
    modality: "speaking",
  });
  assert.equal(spoken.dims.grammar.status, "not-checked");
  const spanish = analyzeProduction({
    task,
    lesson: math,
    text: "Son equivalentes porque hay tres grupos y cada grupo tiene x y 2, entonces es 3x + 6.",
    level: "light",
  });
  assert.equal(responseLanguage("Son equivalentes porque hay tres grupos y cada grupo"), "es");
  assert.equal(responseLanguage("El agua sube"), "es");
  assert.equal(responseLanguage("Más rápido"), "es");
  assert.equal(responseLanguage("3x + 6 no"), "en");
  assert.equal(responseLanguage("3x + 6 is same."), "en");
  assert.equal(responseLanguage("warm faster"), "en");
  assert.equal(spanish.dims.grammar.status, "not-checked");
  assert.equal(spanish.dims.sentences.status, "not-checked");
  assert.ok(spanish.contentOk && spanish.reasoningOk);
});

const obs = (rows) =>
  observations(
    rows.map(([task, level, ok, extra = {}], i) => ({
      id: `e${i}`,
      kind: "attempt",
      task,
      level,
      contentOk: ok,
      reasoningOk: ok,
      ...extra,
    })),
  );

test("help fades only after two different tasks, and comes back after two misses", () => {
  assert.equal(recommendLevel([]).level, "substantial");
  assert.equal(
    recommendLevel(obs([["a", "substantial", true]])).level,
    "substantial",
    "one success is not enough",
  );
  assert.equal(
    recommendLevel(
      obs([
        ["a", "substantial", true],
        ["a", "substantial", true],
      ]),
    ).level,
    "substantial",
    "the same task twice is one observation",
  );
  const fade = recommendLevel(
    obs([
      ["a", "substantial", true],
      ["b", "substantial", true],
    ]),
  );
  assert.equal(fade.level, "light");
  assert.equal(fade.basedOn.length, 2);
  assert.ok(fade.why.en && fade.why.es && fade.suggestedOnly);
  assert.equal(
    recommendLevel(
      obs([
        ["a", "light", false],
        ["b", "light", false],
      ]),
    ).level,
    "substantial",
  );
  assert.equal(
    recommendLevel(
      obs([
        ["a", "light", true, { helped: true }],
        ["b", "light", true, { helped: true }],
      ]),
    ).level,
    "substantial",
  );
  assert.equal(
    recommendLevel(obs([["a", "light", true]]), { pin: "independent" }).level,
    "independent",
  );
});

test("access supports survive fading, and asking for help is one step with no penalty", () => {
  const prefs = Object.fromEntries(ACCESS_SUPPORTS.map((id) => [id, true]));
  recommendLevel(
    obs([
      ["a", "light", true],
      ["b", "light", true],
    ]),
  );
  assert.deepEqual(keptAccess(prefs), [...ACCESS_SUPPORTS]);
  assert.deepEqual(askForHelp("independent").level, "light");
  assert.deepEqual(askForHelp("light").level, "substantial");
  assert.deepEqual(askForHelp("substantial"), { level: "substantial", openModel: true });
});

test("outcomes distinguish independent, supported, emerging, persistent and not enough", () => {
  assert.equal(classifyOutcome([]).id, "insufficient");
  assert.equal(classifyOutcome(obs([["a", "independent", true]])).id, "independent-success");
  assert.equal(classifyOutcome(obs([["a", "light", true]])).id, "light-success");
  assert.equal(classifyOutcome(obs([["a", "substantial", true]])).id, "substantial-success");
  assert.equal(classifyOutcome(obs([["a", "light", false]])).id, "insufficient");
  assert.equal(
    classifyOutcome(
      obs([
        ["a", "light", false],
        ["b", "light", false],
      ]),
    ).id,
    "emerging",
  );
  assert.equal(
    classifyOutcome(
      obs([
        ["a", "light", false, { misconception: "m" }],
        ["b", "light", false, { misconception: "m" }],
      ]),
    ).id,
    "persistent-misconception",
  );
});

test("evidence keeps dimensions apart, cites events and says when there is not enough", () => {
  const empty = summarize([]);
  assert.ok(
    empty.dimensions.length === 8 && empty.dimensions.every((d) => d.status === "insufficient"),
  );
  assert.deepEqual(
    interpretations(empty, math).map((r) => r.id),
    ["gather"],
  );
  const { record } = replay(
    math,
    JSON.parse(
      readFileSync(
        new URL("../access-practice-lab/content/cycle/demo-journey.json", import.meta.url),
      ),
    ),
  );
  const s = summarize(record.events);
  const status = Object.fromEntries(s.dimensions.map((d) => [d.id, d.status]));
  assert.equal(status.response, "improved");
  assert.equal(status.independent, "shown");
  assert.equal(status.transfer, "shown");
  for (const d of s.dimensions)
    for (const id of d.evidence)
      assert.ok(
        record.events.some((e) => e.id === id),
        `${d.id} cites a real event`,
      );
  assert.equal(s.score, undefined);
  assert.equal(s.percent, undefined);
  assert.ok(plainProgress(s).lines.length >= 3);
});

test("a correct choice alone never counts as explanation", () => {
  const record = { events: [], drafts: {}, answers: {} };
  addEvent(record, {
    kind: "check",
    task: "in-which",
    domain: "content",
    ok: true,
    level: "substantial",
  });
  const status = Object.fromEntries(
    summarize(record.events).dimensions.map((d) => [d.id, d.status]),
  );
  assert.equal(status.content, "supported");
  assert.equal(status.reasoning, "insufficient");
});

test("synthetic profiles are labelled as synthetic and cover the required learner patterns", () => {
  assert.ok(PROFILES.length >= 6);
  assert.match(readFileSync(new URL("./cycle/profiles.mjs", import.meta.url), "utf8"), /SYNTHETIC/);
  for (const p of PROFILES) assert.doesNotThrow(() => runProfile(p));
});

test("records stay on the device, feed the shared ledger without text, and can be deleted", () => {
  const io = memory();
  const data = loadCycle(io.read);
  const record = lessonRecord(data, math.id);
  const task = math.stages.express.task;
  const text = "They are equivalent because each group has 3x and 6.";
  const analysis = analyzeProduction({ task, lesson: math, text, level: "light" });
  addDraft(record, task.id, { text, level: "light", modality: "writing", kind: "attempt" });
  recordAttempt(
    {
      record,
      lesson: math,
      task,
      stage: "express",
      context: "familiar",
      analysis,
      level: "light",
      kind: "attempt",
    },
    io,
  );
  saveCycle(data, io.write);
  assert.ok(io.m.get(CYCLE_KEY).includes(text));
  assert.ok(!io.m.get(LEDGER_KEY).includes(text), "the shared ledger holds numbers, not words");
  assert.ok(
    CYCLE_KEY.startsWith("accessPracticeLab:v1:"),
    "backup, restore and start-fresh already cover it",
  );
  const without = exportEvidence(data, math.id);
  assert.equal(without.drafts, undefined);
  assert.ok(!JSON.stringify(without).includes(text));
  assert.ok(JSON.stringify(exportEvidence(data, math.id, { includeText: true })).includes(text));
  deleteLesson(data, math.id, io);
  assert.equal(data.lessons[math.id], undefined);
  assert.equal(JSON.parse(io.m.get(LEDGER_KEY)).entries.length, 0);
});

test("the lab's backup carries Learning Cycle work and never overwrites what is on the device", () => {
  // A localStorage stand-in whose stored keys are its enumerable properties, as in a browser.
  const fake = {};
  Object.defineProperties(fake, {
    getItem: { value: (k) => (Object.hasOwn(fake, k) ? fake[k] : null) },
    setItem: { value: (k, v) => void (fake[k] = String(v)) },
    removeItem: { value: (k) => void delete fake[k] },
  });
  globalThis.localStorage = fake;
  try {
    fake.setItem(
      CYCLE_KEY,
      JSON.stringify({ v: 1, alias: "S-1", lessons: { a: { stage: "express" } } }),
    );
    const code = exportCode();
    fake.setItem(
      CYCLE_KEY,
      JSON.stringify({
        v: 1,
        alias: "",
        lessons: { a: { stage: "transfer" }, b: { stage: "access" } },
      }),
    );
    importCode(code);
    const merged = JSON.parse(fake.getItem(CYCLE_KEY));
    assert.equal(merged.lessons.a.stage, "transfer", "this device wins");
    assert.equal(merged.alias, "S-1");
    fake.removeItem(CYCLE_KEY);
    importCode(code);
    assert.equal(
      JSON.parse(fake.getItem(CYCLE_KEY)).lessons.a.stage,
      "express",
      "an empty device receives the backup",
    );
  } finally {
    delete globalThis.localStorage;
  }
});

test("the first draft is never trimmed away", () => {
  const record = { drafts: {} };
  for (let i = 0; i < 30; i++) addDraft(record, "t", { text: `draft ${i}` });
  assert.equal(record.drafts.t[0].text, "draft 0");
  assert.equal(record.drafts.t.at(-1).text, "draft 29");
  assert.ok(record.drafts.t.length <= 12);
});

test("a damaged or hostile stored record is read safely", () => {
  const data = {
    v: 1,
    alias: "",
    lessons: {
      x: {
        events: "no",
        drafts: { t: [null, { text: 3 }, { text: "ok" }] },
        answers: [],
        reflections: {},
      },
    },
  };
  const record = lessonRecord(data, "x");
  assert.deepEqual(record.events, []);
  assert.deepEqual(
    record.drafts.t.map((d) => d.text),
    ["ok"],
  );
  assert.deepEqual(record.answers, {});
  assert.deepEqual(record.reflections, []);
});

test("imported evidence files are treated as untrusted", () => {
  assert.equal(cleanAlias("<img src=x>Maria Lopez"), "IMGSRCXMARIA");
  assert.throws(() => parseEvidence("{}"), /not a Learning Cycle/);
  assert.throws(() => parseEvidence("x".repeat(500_000)), /too large/);
  const file = JSON.stringify({
    kind: "lp.cycle.evidence/1",
    lesson: math.id,
    alias: "s-01",
    drafts: { t: [{ text: "secret words" }] },
    events: [
      {
        id: "1",
        kind: "attempt",
        task: "<script>alert(1)</script>",
        level: "light",
        dims: { content: "met", "<b>": "x" },
        text: "secret",
        supports: ["frames", "<x>"],
        name: "A Person",
      },
      { id: "2", kind: "not-a-kind" },
    ],
  });
  const parsed = parseEvidence(file, [...LESSON_IDS]);
  assert.equal(parsed.events.length, 1);
  assert.equal(parsed.events[0].task, "");
  assert.deepEqual(parsed.events[0].dims, { content: "met" });
  assert.deepEqual(parsed.events[0].supports, ["frames"]);
  assert.ok(!JSON.stringify(parsed).includes("secret"));
  assert.ok(!JSON.stringify(parsed).includes("A Person"));
  assert.throws(
    () => parseEvidence(file.replace(math.id, "other"), [...LESSON_IDS]),
    /does not know/,
  );
});

test("class view groups learners by what they need next", () => {
  const learners = PROFILES.slice(0, 4).map((p, i) => ({
    alias: `S-0${i + 1}`,
    events: runProfile(p).record.events,
  }));
  const groups = Object.fromEntries(groupByNeed(math, learners).map((g) => [g.read.id, g.who]));
  assert.ok(groups.language.includes("S-01"));
  assert.ok(groups.concept.includes("S-02"));
  assert.ok(groups.fade.includes("S-03"));
  assert.ok(groups.ready.includes("S-04"));
});

test("teacher plans and family sheets export as real Word files in every setting", () => {
  for (const id of LESSON_IDS) {
    const lesson = loadLesson(id);
    const plan = loadTeacher(id);
    for (const setting of plan.settings) {
      const resource = planResource(lesson, plan, setting.id);
      const bytes = docxBytes(resource);
      assert.equal(String.fromCharCode(bytes[0], bytes[1]), "PK");
      const text = Buffer.from(bytes).toString("utf8");
      assert.ok(text.includes("The Language Page"));
      assert.ok(!text.includes("Math Literacy Studio"));
    }
    for (const lang of ["en", "es"]) {
      const family = familyResource(lesson, [], lang);
      const text = Buffer.from(docxBytes(family)).toString("utf8");
      assert.ok(!/\bWIDA\b/.test(text), "family pages do not use WIDA terms");
    }
  }
});

test("teacher text never lives in a student record", () => {
  for (const id of LESSON_IDS) {
    const student = readFileSync(
      new URL(`../access-practice-lab/content/cycle/${id}.json`, import.meta.url),
      "utf8",
    );
    for (const move of loadTeacher(id).talkMoves) assert.ok(!student.includes(move.en));
    assert.ok(produceTasks(loadLesson(id)).length === 3);
  }
});

test("the models compute what they say", () => {
  assert.deepEqual(areaValues({ a: 3, b: 2, x: 4 }), { grouped: 18, expanded: 18, partial: 14 });
  for (const d of ["near", "far"])
    assert.ok(
      trialTime("warm", d) < trialTime("room", d) && trialTime("room", d) < trialTime("cold", d),
    );
  for (let i = 0; i < 3; i++)
    assert.ok(trialTime("warm", "near", i) < trialTime("cold", "near", i));
  assert.equal(
    fairness([
      { temperature: "cold", distance: "near" },
      { temperature: "warm", distance: "near" },
    ]),
    "fair",
  );
  assert.equal(
    fairness([
      { temperature: "cold", distance: "near" },
      { temperature: "warm", distance: "far" },
    ]),
    "two-variables",
  );
});

test("research tools: agreement is computed correctly and never overstated", () => {
  const r = agreement(parseCsv("item,a,b\n1,0,0\n2,1,1\n3,2,2\n4,1,2\n5,,1"));
  assert.equal(r.n, 4);
  assert.equal(r.missing, 1);
  assert.ok(Math.abs(r.percent - 0.75) < 1e-9);
  assert.ok(Math.abs(r.kappa - (0.75 - 0.3125) / (1 - 0.3125)) < 1e-9);
  assert.ok(r.weighted > r.kappa);
  assert.equal(
    agreement([
      [1, 1],
      [1, 1],
    ]).kappa,
    null,
  );
  const out = summaryCsv([
    {
      name: "a.json",
      text: JSON.stringify({
        kind: "lp.cycle.evidence/1",
        lesson: math.id,
        alias: "-S1",
        events: [],
      }),
    },
    { name: "b.json", text: "nope" },
  ]);
  assert.equal(out.rows, 1);
  assert.equal(out.problems.length, 1);
  assert.match(out.csv, /'-S1/);
  assert.ok(!/gain|average|percent/i.test(out.csv));
});
