// Seeded items from every Fluency Lab skill and difficulty path, checked against an independent solver
// (generator-verification.solver.mjs) that reads only the question text.
// Paths per skill: legacy (generateProblem), adaptive levels 0 and 1 (2 is checked identical to 1), variant tiers 1-5
// (all supported types in rotation), built-answer items, and story rewrites of legacy/variant items.
// Run: node math/fluency-lab/generator-verification.test.mjs   Env: GEN_ITEMS (items per skill per path, default 200),
// GEN_SKILLS (comma list of grade:id). A failing item reproduces from skill + path + index.
import assert from "node:assert/strict";
import { availableParallelism } from "node:os";
import { test } from "node:test";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { attempt, canon, expectation, normalize, reduce, solve, text } from "./generator-verification.solver.mjs";

const PER_CELL = Number(process.env.GEN_ITEMS || 200);
const PATHS = ["legacy", "adaptive0", "adaptive1", "tier1", "tier2", "tier3", "tier4", "tier5", "built"];

async function loadApp() {
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => null, setItem() {}, removeItem() {} } });
  Object.defineProperty(globalThis, "window", { configurable: true, value: globalThis });
  const bank = await import("./problem-bank.js");
  const tutor = await import("./tutor-engine.js");
  const variants = await import("./problem-types-4.js");
  const built = await import("./adaptive-item.js");
  const responses = await import("./response-items.js");
  const spanish = await import("./question-es.js");
  const stories = await import("./story-problems.js");
  return { ...bank, ...tutor, ...variants, ...built, ...responses, ...spanish, ...stories };
}

const keyOf = (skill) => `${skill.grade}:${skill.id}`;
const seedOf = (text) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const labelOf = (choice) => String(typeof choice === "object" && choice ? (choice.label ?? choice.text ?? choice.value) : choice);
const same = (s) => normalize(s).toLowerCase();
const digits = (s) => (String(s).replace(/,(?=\d{3}(?!\d))/g, "").match(/\d+/g) || []).sort().join(",");
const BAD_TEXT = /\bNaN\b|\bundefined\b|\bnull\b|\bInfinity\b|\[object/;
// Numbers a hint may name as a fact of the topic (minutes in an hour, degrees in a line, ...).
const CONSTANTS = new Set(["10", "12", "60", "90", "100", "180", "360", "1000", "3.14"]);
const COUNTING = /count (all )?the (counters|dots)|how many (counters|dots|blocks|beads|buttons|seeds|shells|stars)|array shows|quantity do you see|number do the scattered|number is represented|total number of counters|can you count|how many are there/i;

function badValues(value, path, out) {
  if (typeof value === "string") {
    if (BAD_TEXT.test(value)) out.push(`${path}="${value}"`);
  } else if (typeof value === "number") {
    if (!Number.isFinite(value)) out.push(`${path}=${value}`);
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) badValues(v, `${path}.${k}`, out);
  }
  return out;
}

// Counting questions are answered by the picture, not the words: count the picture's own data.
function fromPicture(item) {
  const m = item.model;
  if (!m || !COUNTING.test(item.question)) return null;
  let count = null;
  if (m.type === "counters") count = m.filled;
  else if (m.type === "dotpattern") count = m.dots.length;
  else if (m.graphic === "array") count = m.config.rows * m.config.cols;
  if (!Number.isInteger(count)) return null;
  return { show: `${count} (counted from the picture)`, ok: (a) => canon(a) === `n:${count}`, picture: true };
}

// Stems that ask the learner to count what is on screen are unanswerable without the picture.
const NEEDS_PICTURE = /how many (counters|dots|blocks|beads|buttons|seeds|shells|stars) are shown\?|count (all )?the (counters|dots) |in this (arrangement|layout)/i;

// "Which point shows ..." is answered with a letter: the point so labelled must sit on the value solved from the words.
function onNumberLine(item, expected) {
  const points = item.model?.config?.points;
  if (!expected?.value || !points || !/^A frog .*Which point shows/.test(item.question)) return expected;
  const ok = (label) => {
    const point = points.find((p) => p.label === label);
    return Boolean(point) && expected.ok(`${point.value.n}/${point.value.d}`);
  };
  return { show: `the point at ${expected.show}`, ok };
}

function hintStates(item) {
  const hint = same(item.hint || "");
  const question = same(item.question);
  return [...new Set([...item.answers, item.displayAnswer].map((a) => same(a ?? "")))].find((form) => {
    const distinctive = /^-?\d{2,}$|^-?\d+[./:]\d+$|^\(.+\)$/.test(form) || (form.length >= 16 && /[a-z0-9]/.test(form));
    if (!distinctive || CONSTANTS.has(form) || question.includes(form)) return false;
    const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\w./-])${escaped}(?![\\w/]|\\.\\d)`).test(hint);
  });
}

// error analysis: the first step whose value differs from the problem's value is the mistake.
function workedExample(question) {
  const q = normalize(question);
  const m = /^A classmate worked on this: (.+?) Step 1: (.+)\. (Which step is the first one with a mistake\?|What should Step (\d) be\?|What went wrong in Step (\d)\?)$/.exec(q);
  if (!m) return null;
  const [, problem, stepText, ask, should, wrong] = m;
  const bare = problem.replace(/\.$/, "");
  const task = () => {
    const known = solve(problem);
    return known?.key ?? (known?.value ? text(known.value) : null);
  };
  const truth = attempt(() => reduce(bare)) ?? attempt(task);
  if (!truth) return null;
  const valueOf = (line) => attempt(() => reduce(line));
  const steps = stepText.split(/\. Step \d: /).map(valueOf);
  if (steps.includes(null)) return null;
  const first = steps.findIndex((v) => v !== truth) + 1;
  if (!first) return expectation("a step that is wrong (none found)", () => false);
  if (ask.startsWith("Which")) return expectation(`Step ${first}`, (a) => a === `Step ${first}`);
  if (should)
    return Number(should) === first
      ? expectation(`a step worth ${truth}`, (a) => valueOf(a) === truth)
      : expectation(`first wrong step is ${first}, not ${should}`, () => false);
  // The mistake's label is wording; only the step number can be checked.
  return expectation(`first wrong step ${wrong}`, () => Number(wrong) === first, { partial: true });
}

/** All problems with one item: [[check, detail]], plus how (or whether) its answer was solved independently. */
export function verify(app, item) {
  const fail = [];
  const note = (check, detail = "") => fail.push([check, detail]);
  const answers = Array.isArray(item.answers) ? item.answers.map(String) : [];
  if (!String(item.question || "").trim()) note("empty", "question");
  if (!answers.length || answers.some((a) => !a.trim()) || !String(item.displayAnswer ?? "").trim()) note("empty", "answer");
  const { meta, skill, ...shown } = item;
  const bad = badValues(shown, "item", []);
  const spanishStem = app.questionEs(item);
  if (spanishStem && BAD_TEXT.test(spanishStem)) bad.push(`questionEs="${spanishStem}"`);
  if (bad.length) note("bad-text", bad.slice(0, 2).join("; "));
  if (fail.some(([c]) => c === "empty")) return { fail, solved: "none" };
  if (NEEDS_PICTURE.test(item.question) && !item.model) note("picture-missing", "the stem asks about a picture; item.model is empty");

  const worked = item.question.startsWith("A classmate worked on this");
  const expected = worked ? attempt(() => workedExample(item.question)) : onNumberLine(item, solve(item.question, item.response)) || fromPicture(item);
  if (expected) {
    const wrong = answers.find((a) => !expected.ok(a));
    if (wrong !== undefined) note("wrong-answer", `stated "${wrong}", solved ${expected.show}`);
  }

  if (Array.isArray(item.choices)) {
    const labels = item.choices.map(labelOf);
    const keys = labels.map(same);
    const hits = keys.filter((k) => k === same(answers[0])).length;
    if (hits !== 1) note("choices-answer-once", `answer "${answers[0]}" appears ${hits} times in ${JSON.stringify(labels)}`);
    const dup = keys.find((k, i) => keys.indexOf(k) !== i);
    if (dup !== undefined) note("duplicate-choices", `"${dup}" in ${JSON.stringify(labels)}`);
    const others = labels.filter((label) => same(label) !== same(answers[0]));
    // Exempt only when the solver enforces the written form the stem asks for and rejects this spelling.
    const equal = others.find((label) => canon(label) === canon(answers[0]) && !(expected?.formOnly && !expected.ok(label)));
    if (equal !== undefined) note("equal-distractor", `"${equal}" equals answer "${answers[0]}" in ${JSON.stringify(labels)}`);
    const graded = others.find((label) => app.validateAnswer(label, item));
    if (graded !== undefined) note("checker-accepts-distractor", `"${graded}" is graded correct; answer "${answers[0]}"`);
    // A step-number-only solution cannot judge which of the worded reasons is right.
    if (expected && !expected.partial) {
      const right = labels.filter((label) => expected.ok(label));
      if (right.length !== 1) note("choice-correctness", `${right.length} correct choices for ${expected.show}: ${JSON.stringify(labels)}`);
    }
  }

  const typed = item.response || !item.displayAnswer ? answers : [...answers, String(item.displayAnswer)];
  const refused = typed.find((a) => !app.validateAnswer(a, item));
  if (refused !== undefined) note("checker-refuses", `"${refused}"`);
  const leaked = hintStates(item);
  if (leaked) note("hint-states-answer", `hint "${item.hint}" contains "${leaked}"`);
  if (app.isWordy(item.question)) {
    if (!spanishStem || spanishStem === item.question) note("spanish-missing", "");
    else if (digits(spanishStem) !== digits(item.question)) note("spanish-numbers", spanishStem);
  }
  const solved = !expected ? "none" : expected.picture ? "picture" : expected.partial ? "partial" : "solved";
  return { fail, solved };
}

// ---------- one job: PER_CELL items of one skill on one path ----------
function draw(app, skill, path, rng, index) {
  if (path === "legacy") return { item: app.generateProblem(skill, rng) };
  if (path.startsWith("adaptive")) return { item: app.adaptiveProblem(skill, rng, Number(path.at(-1))) };
  if (path === "built") {
    let first = true; // force the "build it" branch the app takes one time in three
    const item = app.builtAnswerItem(skill, () => (first ? ((first = false), 0) : rng()), 3);
    return { item, skipped: !item };
  }
  const level = Number(path.at(-1));
  const types = app.variantsFor(skill, level);
  const type = types[index % types.length];
  return { item: app.generateVariant(skill, rng, { level, type }), type };
}

function runJob(app, { key, path }) {
  const skill = app.ALL_SKILLS.find((s) => keyOf(s) === key);
  const rng = app.seededRandom(seedOf(`${key}|${path}`));
  const storyRng = app.seededRandom(seedOf(`${key}|${path}|story`));
  const out = { key, path, items: 0, stories: 0, skipped: 0, buckets: { solved: 0, partial: 0, picture: 0, none: 0 }, failures: {}, unsolved: null };
  const record = (check, detail, where, item) => {
    const entry = (out.failures[check] ??= { count: 0, sample: null });
    entry.count += 1;
    entry.sample ??= { where, detail, q: item?.question, a: item?.answers, type: item?.type };
  };
  const run = (item, where) => {
    let result;
    try {
      result = verify(app, item);
    } catch (error) {
      record("check-threw", error.message, where, item);
      return;
    }
    const { fail, solved } = result;
    out.buckets[solved] += 1;
    if (solved === "none") out.unsolved ??= item.question;
    for (const [check, detail] of fail) record(check, detail, where, item);
  };
  for (let index = 0; index < PER_CELL; index += 1) {
    const where = `${path}#${index}`;
    try {
      const { item, skipped, type } = draw(app, skill, path, rng, index);
      if (skipped) out.skipped += 1;
      else if (!item) record("generation", `null (type ${type}: ${app.lastError?.message})`, where);
      else {
        out.items += 1;
        run(item, where);
        const story = app.storyFor(item, storyRng, skill);
        if (story) {
          out.stories += 1;
          run(story, `${where} story`);
        }
      }
    } catch (error) {
      record("generation", `threw ${error.message}`, where);
    }
  }
  if (path === "adaptive1") {
    const [one, two] = [1, 2].map((level) => {
      const r = app.seededRandom(seedOf(key));
      return JSON.stringify(Array.from({ length: 10 }, () => ({ ...app.adaptiveProblem(skill, r, level), level: 0 })));
    });
    if (one !== two) record("level2-differs", "adaptive level 2 no longer equals level 1; give it its own path", path);
  }
  return out;
}

// ---------- fan out ----------
async function runAll(app) {
  const only = process.env.GEN_SKILLS?.split(",");
  const skills = app.ALL_SKILLS.filter((s) => !only || only.includes(keyOf(s)));
  const jobs = skills.flatMap((s) => PATHS.filter((p) => p !== "built" || app.responseMakersFor(s).length).map((path) => ({ key: keyOf(s), path })));
  const results = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () =>
      new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url));
        const feed = () => (next < jobs.length ? worker.postMessage(jobs[next++]) : worker.terminate().then(resolve));
        worker.on("error", reject);
        worker.on("message", (message) => {
          if (message !== "ready") results.push(message);
          feed();
        });
      }),
    ),
  );
  return { skills, jobs, results };
}

async function main() {
  const started = performance.now();
  const app = await loadApp();
  const { skills, jobs, results } = await runAll(app);
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  const total = (f) => results.reduce((sum, r) => sum + f(r), 0);
  const [items, stories] = [total((r) => r.items), total((r) => r.stories)];
  const all = items + stories;
  const buckets = Object.fromEntries(["solved", "partial", "picture", "none"].map((b) => [b, total((r) => r.buckets[b])]));
  const share = (x) => `${((100 * x) / all).toFixed(1)}%`;
  const bySkill = skills.map((s) => {
    const mine = results.filter((r) => r.key === keyOf(s));
    const sum = (b) => mine.reduce((t, r) => t + r.buckets[b], 0);
    return { key: keyOf(s), solved: sum("solved"), rest: sum("partial") + sum("picture") + sum("none") };
  });

  const grouped = (check) => {
    const lines = new Map();
    for (const r of results) {
      const f = r.failures[check];
      if (!f) continue;
      const g = lines.get(r.key) || { count: 0, paths: [], sample: f.sample };
      g.count += f.count;
      g.paths.push(r.path);
      lines.set(r.key, g);
    }
    return [...lines].map(([key, g]) => `${key} x${g.count} [${g.paths.join(",")}] ${JSON.stringify(g.sample)}`);
  };
  const clean = (check) => {
    const lines = grouped(check);
    assert.equal(lines.length, 0, `${lines.length} skill(s) fail "${check}":\n${lines.join("\n")}`);
  };

  test("coverage report", (t) => {
    t.diagnostic(`skills ${skills.length}, skill-path cells ${jobs.length}, items ${items} + ${stories} story rewrites, ${total((r) => r.skipped)} built draws the app discards, ${seconds}s`);
    t.diagnostic(`answer solved from the question text ${buckets.solved} (${share(buckets.solved)}); step number only ${buckets.partial} (${share(buckets.partial)}); counted from the picture ${buckets.picture} (${share(buckets.picture)}); invariants only ${buckets.none} (${share(buckets.none)})`);
    t.diagnostic(`skills with every item solved ${bySkill.filter((s) => !s.rest).length}, some ${bySkill.filter((s) => s.solved && s.rest).length}, none ${bySkill.filter((s) => !s.solved).length}`);
    if (process.env.GEN_UNSOLVED) for (const r of results.filter((x) => x.unsolved)) console.log(`UNSOLVED ${r.key} ${r.path} ${r.unsolved}`);
    for (const s of skills) assert.ok(results.some((r) => r.key === keyOf(s) && r.items), `${keyOf(s)} produced no items`);
  });

  test("the checks catch broken items", () => {
    const good = { question: "1/4 + 1/4 = ?", answers: ["1/2"], displayAnswer: "1/2", hint: "Add the parts.", kind: "fraction", choices: null };
    const caught = (patch) => verify(app, { ...good, ...patch }).fail.map(([c]) => c);
    assert.deepEqual(caught({}), []);
    assert.ok(caught({ answers: ["2/3"], displayAnswer: "2/3" }).includes("wrong-answer"));
    assert.ok(caught({ choices: ["1/2", "2/4", "3/4"] }).includes("equal-distractor"));
    assert.ok(caught({ choices: ["1/2", "3/4", "3/4"] }).includes("duplicate-choices"));
    assert.ok(caught({ choices: ["1/3", "3/4"] }).includes("choices-answer-once"));
    assert.ok(caught({ choices: ["1/2", "2/4"] }).includes("checker-accepts-distractor"));
    assert.ok(caught({ choices: ["1/2", "3/4"] }).every((c) => c !== "choice-correctness"));
    assert.ok(caught({ choices: ["1/2", "2/4"] }).includes("choice-correctness"));
    assert.ok(caught({ question: "How many dots are shown?", answers: ["3"], displayAnswer: "3", kind: "number" }).includes("picture-missing"));
    assert.ok(caught({ unit: "undefined" }).includes("bad-text"));
    assert.ok(caught({ question: "Please ponder one half." }).includes("spanish-missing"));
    assert.ok(caught({ question: "12 + 13 = ?", answers: ["25"], displayAnswer: "25", hint: "It is 25." }).includes("hint-states-answer"));
  });

  test("every draw produces an item", () => clean("generation"));
  test("no check throws on a generated item", () => clean("check-threw"));
  test("adaptive level 2 is still level 1", () => clean("level2-differs"));
  test("no empty question or answer", () => clean("empty"));
  test("no NaN, undefined, null, Infinity or [object in any text or number", () => clean("bad-text"));
  test("stated answers match the independent solution", () => clean("wrong-answer"));
  test("exactly one choice is correct by independent solution", () => clean("choice-correctness"));
  test("choices contain the stated answer exactly once", () => clean("choices-answer-once"));
  test("no duplicate choices", () => clean("duplicate-choices"));
  test("no distractor equals the answer in value", () => clean("equal-distractor"));
  test("the app's checker accepts the stated and displayed answer", () => clean("checker-refuses"));
  test("the app's checker rejects every distractor", () => clean("checker-accepts-distractor"));
  test("a stem that asks about a picture ships one", () => clean("picture-missing"));
  test("the hint does not state the answer", () => clean("hint-states-answer"));
  test("wordy stems have Spanish", () => clean("spanish-missing"));
  test("Spanish stems keep the English numbers", () => clean("spanish-numbers"));
}

if (isMainThread) await main();
else {
  const app = await loadApp();
  parentPort.on("message", (job) => parentPort.postMessage(runJob(app, job)));
  parentPort.postMessage("ready");
}
