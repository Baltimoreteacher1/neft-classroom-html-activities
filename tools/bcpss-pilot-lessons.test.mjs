#!/usr/bin/env node
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
// BCPSS pilot lessons and the shared rules behind them: the math is recomputed from the drawn objects, figures match
// their questions, writing is checked by part (never by word count), feedback belongs to the choice that was made,
// first tries stay apart from retries and hints, and nothing meant for the teacher reaches a student page.
import { CURRICULUM_MAP } from "../db/seeds/bcpss/v2/curriculum-map.mjs";
import { renderLessonHtml } from "../functions/_lib/bcpss/lesson-doc.js";
import { renderLessonDocx } from "../functions/_lib/bcpss/lesson-docx.js";
import { loadLesson, loadLessons } from "../functions/_lib/bcpss/lessons.js";
import { feedbackFor, mergeTries, triesText } from "../shared/bcpss/choice-feedback.js";
import { draftStatus, labeledParts, partWritten } from "../shared/bcpss/draft-check.js";
import {
  figureAlt,
  figureHtml,
  figureList,
  figureProblems,
} from "../shared/bcpss/lesson-figures.js";

const PILOTS = ["g1-ela-u2-l07", "g6-math-u2-l01", "g8-sci-u1-l01", "g8-ss-u1-l01"];
const lessons = await Promise.all(PILOTS.map(loadLesson));
const step = (l, name) => l.arc.find((s) => s.step === name).activity;
const choicesOf = (a) => [a.payload.items, a.payload.questions].filter(Array.isArray).flat();
const labelOf = (o) => (typeof o === "string" ? o : o.label);

const dom = new JSDOM(
  '<!doctype html><html lang="en"><body><div id="stLive"></div></body></html>',
  {
    url: "https://example.test/",
    pretendToBeVisual: true,
  },
);
const { window } = dom;
for (const k of ["window", "document", "Node", "HTMLElement", "Event"])
  Object.defineProperty(globalThis, k, {
    value: k === "window" ? window : window[k],
    configurable: true,
  });
globalThis.CSS = { escape: String };
window.matchMedia = () => ({ matches: true });
let network = 0;
globalThis.fetch = window.fetch = () => {
  network++;
  return Promise.reject(new Error("no network"));
};
const { shuffle, rng } = await import("../bcpss-teachers/language-studio/studio-core.js");

async function mount(activity, { level = "l3_4", saved = null, grade = "6" } = {}) {
  document.body.querySelector("main")?.remove();
  const root = document.createElement("main");
  document.body.append(root);
  const ctx = {
    payload: activity.payload,
    activity,
    level,
    unit: { id: "u", grade },
    studio: { vocab: [] },
    shuffle,
    rng,
    tts: async () => false,
    announce() {},
    vocabIcon: () => "",
    state: saved,
    saveState: (s) => {
      ctx.state = JSON.parse(JSON.stringify(s));
    },
    loadState: () => ctx.state,
    done: (r) => {
      ctx.result = r;
    },
  };
  const mod = await import(`../bcpss-teachers/language-studio/studio-kinds/${activity.kind}.js`);
  ctx.cleanup = mod.default(root, ctx);
  ctx.$ = (s) => root.querySelector(s);
  ctx.$$ = (s) => [...root.querySelectorAll(s)];
  ctx.button = (label) => ctx.$$("button").find((b) => b.textContent.trim().startsWith(label));
  ctx.type = (i, text) => {
    const area = ctx.$(`#ws-${i}`);
    area.value = text;
    area.dispatchEvent(new window.Event("input", { bubbles: true }));
  };
  return ctx;
}

// ---------- content ----------
test("ratios: every answer is recomputed from the objects in the picture", () => {
  const l = lessons[1];
  const ratio = (a, b) => `${a} to ${b}`;
  const [tomato, pepper] = step(l, "input").payload.figure.rows.map((r) => r.count);
  assert.deepEqual([tomato, pepper], [4, 7]);
  const want = [ratio(tomato, pepper), ratio(pepper, tomato), ratio(tomato, tomato + pepper)];
  assert.deepEqual(want, ["4 to 7", "7 to 4", "4 to 11"]);
  step(l, "input").payload.items.forEach((it, i) => {
    assert.equal(it.options[it.answer].label, want[i]);
    assert.ok(
      it.options.every((o) => !o.icon),
      "no icon marks the right choice",
    );
  });
  assert.ok(step(l, "produce").payload.model.includes(`4 to ${tomato + pepper}`));
  const items = l.exit_check.payload.items;
  const [cans, bottles] = items[0].figure.rows.map((r) => r.count);
  assert.equal(items[0].options[items[0].answer], ratio(bottles, cans));
  assert.equal(items[1].options[items[1].answer], ratio(cans, cans + bottles));
  assert.match(items[2].options[items[2].answer], /apples to oranges is 5 to 2/);
  assert.ok(![tomato, pepper].includes(cans) && ![tomato, pepper].includes(bottles), "new counts");
  const gap = step(l, "interact");
  assert.equal(gap.title, "Garden Bed Secrets");
  assert.equal(gap.kind, "info_gap");
});

test("figures: one drawn object per unit, different shapes, and the same counts in the alt text", () => {
  for (const l of lessons)
    for (const a of [...l.arc.map((s) => s.activity), l.exit_check])
      for (const f of [a.payload, ...choicesOf(a)].flatMap((x) => figureList(x.figure))) {
        assert.deepEqual(figureProblems(f), [], l.id);
        if (f.type !== "groups") continue;
        for (const r of f.rows) {
          const drawn = figureHtml(f).split(`data-mark="${r.mark}"`).length - 1;
          assert.equal(drawn, r.count, `${l.id} ${r.label}`);
          assert.ok(figureAlt(f).includes(`${r.label}: ${r.count}`));
        }
      }
});

test("figures escape authored text", () => {
  const html = figureHtml({
    type: "source",
    items: [{ kind: "a", title: "<img src=x>", text: "b" }],
  });
  assert.ok(!html.includes("<img"));
});

test("each pilot has a decision, facts that do not help, revision, and transfer with new material", () => {
  for (const l of lessons) {
    const p = step(l, "produce").payload;
    assert.ok(p.decide.options[p.decide.answer] && p.evidence.items.some((x) => !x.fits), l.id);
    assert.ok(p.revise.length && p.model, l.id);
    assert.equal(l.review.pedagogy, "pending", "nothing is marked reviewed");
    const transfer = l.exit_check.payload.items.find((x) => x.figure)?.figure;
    assert.ok(transfer, `${l.id}: transfer shows new material`);
    assert.notDeepEqual(transfer, p.figure, l.id);
    const total = l.arc.reduce((n, s) => n + s.minutes, 0);
    assert.equal(l.teacher_card.minutes, total, `${l.id}: the card's minutes add up`);
  }
});

test("each wrong choice in a pilot has its own feedback, and none of it names the answer", () => {
  for (const l of lessons)
    for (const a of [step(l, "input"), step(l, "interact"), l.exit_check])
      for (const it of choicesOf(a).filter((x) => x.options))
        it.options.forEach((o, k) => {
          const line = feedbackFor(it, k);
          if (k === it.answer) return assert.equal(line, "");
          assert.ok(line.length > 12, `${l.id}: ${labelOf(o)}`);
          const right = labelOf(it.options[it.answer]).toLowerCase().replace(/[.“”]/g, "");
          assert.ok(!line.toLowerCase().includes(right), `${l.id}: feedback gives away "${right}"`);
        });
  for (const l of lessons) {
    const a = step(l, "interact");
    if (a.kind !== "word_sort") continue;
    for (const it of a.payload.items.filter((x) => x.feedback))
      for (const c of a.payload.categories)
        assert.ok(
          !it.feedback.toLowerCase().includes(c.name.toLowerCase()),
          `${l.id}: "${it.text}" feedback names a group`,
        );
  }
});

test("a partial authored unit fills its own curriculum row, keeps every id and stays labeled draft", async () => {
  for (const [unit, row] of [
    ["g1-ela-u2", 7],
    ["g8-ss-u1", 1],
  ]) {
    const n = CURRICULUM_MAP[unit].lessons.length;
    const set = await loadLessons(unit);
    assert.equal(set.source, "draft_standards_based");
    assert.deepEqual(
      set.lessons.map((l) => l.id),
      Array.from({ length: n }, (_, i) => `${unit}-l${String(i + 1).padStart(2, "0")}`),
    );
    assert.deepEqual(
      set.lessons.filter((l) => l.source === "authored").map((l) => l.sequence),
      [row],
    );
  }
});

// ---------- print ----------
test("student pages carry the task and no teacher key; the key carries the reasons", () => {
  for (const l of lessons) {
    const p = step(l, "produce").payload;
    const student = renderLessonHtml(l, { part: "student", level: "l3_4" });
    const key = renderLessonHtml(l, { part: "key" });
    const plain = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'");
    assert.ok(
      plain(student).includes(p.decide.q) && student.includes("lf__"),
      `${l.id}: task and figure print`,
    );
    for (const secret of [p.model, p.decide.options[p.decide.answer].note, p.evidence.items[0].why])
      assert.ok(
        !plain(student).includes(secret),
        `${l.id}: student page leaks "${secret.slice(0, 40)}"`,
      );
    assert.ok(plain(key).includes(p.evidence.items[0].why), `${l.id}: key explains the facts`);
    const note = choicesOf(step(l, "interact"))
      .find((x) => Array.isArray(x.feedback))
      ?.feedback.find(Boolean);
    if (note)
      assert.ok(
        plain(key).includes(note) && !plain(student).includes(note),
        `${l.id}: reading notes in the key only`,
      );
    assert.ok(
      renderLessonDocx(l, { part: "student", level: "l3_4" }).length > 4000,
      `${l.id}: Word`,
    );
  }
});

// ---------- writing ----------
test("parts: a short true answer counts; blanks, copied frames and bare starters do not", () => {
  const frame = "For every ___ sunflower plants, there are ___ marigold plants.";
  assert.ok(partWritten("6 to 9", frame));
  assert.ok(partWritten("For every 6 sunflower plants, there are 9 marigold plants.", frame));
  for (const t of ["", "  ", "...", frame, "For every", "For every ___ sunflower plants"])
    assert.ok(!partWritten(t, frame), JSON.stringify(t));
  assert.ok(partWritten("una tortuga", "A [animal] has [body part]."));
  const s = [
    { part: "A", frame: "___" },
    { part: "B", frame: "___" },
    { part: "C", frame: "___", optional: true },
  ];
  const long = "word ".repeat(80);
  assert.deepEqual(
    draftStatus(s, [long, "", ""]).missing,
    ["B"],
    "a long first box is not a finished task",
  );
  assert.ok(draftStatus(s, ["yes", "no", ""]).complete, "optional parts stay optional");
  assert.ok(draftStatus(s, ["yes", "", ""], [false, true]).complete, "drawn or said counts");
});

test("print: a filled second box keeps its own label when the first box is empty", async () => {
  const structure = [
    { part: "Ratio", frame: "" },
    { part: "Flip", frame: "" },
    { part: "Whole", frame: "" },
  ];
  assert.deepEqual(labeledParts(structure, ["", "9 to 6", "6 to 15"]), [
    { part: "Flip", text: "9 to 6" },
    { part: "Whole", text: "6 to 15" },
  ]);
  const c = await mount(lessons[1].extension);
  c.type(1, "9 to 6 because marigolds come first");
  window.print = () => {};
  c.button("Print my writing").click();
  const printed = document.getElementById("stPrintArea").textContent;
  assert.match(printed, /Flip: 9 to 6/);
  assert.doesNotMatch(printed, /Ratio: 9 to 6/);
  window.dispatchEvent(new window.Event("afterprint"));
});

test("writing: concise parts finish; one long part does not; old saves still load", async () => {
  const c = await mount(lessons[1].extension, {
    saved: { parts: ["", "old text here", ""], checks: [true] },
  });
  assert.equal(c.$("#ws-1").value, "old text here", "a save from before this change is restored");
  c.type(0, "word ".repeat(60));
  assert.ok(c.button("I'm done").disabled, "still missing a part");
  assert.match(c.$("#ws-missing").textContent, /Still to do: Whole/);
  c.type(2, "6 to 15");
  assert.ok(!c.button("I'm done").disabled);
  c.button("Compare with a model").click();
  assert.match(c.$(".ws-model").textContent, /Your first draft/);
  c.type(2, "6 to 15 in all");
  c.button("I'm done").click();
  assert.equal(c.result.open, true, "open work is reported as unscored");
  assert.match(c.result.detail, /changed it/);
  assert.equal(c.state.draft[2], "6 to 15", "the first draft is kept");
});

test("thinking path: idea, facts, second look, then writing; the first idea is never overwritten; reload resumes", async () => {
  for (const l of lessons) {
    const a = step(l, "produce");
    const { decide, evidence } = a.payload;
    const wrong = decide.options.findIndex((_, i) => i !== decide.answer);
    const c = await mount(a);
    assert.ok(c.$(".ws-write").hidden, "writing waits");
    c.$(`[data-key=idea${wrong}]`).click();
    assert.ok(
      !c.$("main, .ws").textContent.includes(decide.options[wrong].note),
      "no verdict before the facts",
    );
    c.$("[data-key=proof]").click();
    assert.ok(c.$(".ws-write").hidden, "needs at least one fact");
    const miss = evidence.items.findIndex((x) => !x.fits);
    c.$(`[data-key=fact${miss}]`).click();
    c.$("[data-key=proof]").click();
    assert.ok(
      c.$(".ws").textContent.includes(evidence.items[miss].why),
      "says why this fact does not help",
    );
    assert.ok(c.$(".ws").textContent.includes(decide.options[wrong].note));
    c.$(`[data-key=idea${decide.answer}]`).click();
    assert.equal(c.state.firstIdea, wrong);
    assert.equal(c.state.idea, decide.answer);
    assert.ok(!c.$(".ws-write").hidden);
    const again = await mount(a, { saved: c.state });
    assert.ok(!again.$(".ws-write").hidden, "resumes where the student was");
    assert.equal(again.$(`[data-key=idea${decide.answer}]`).getAttribute("aria-pressed"), "true");
  }
});

test("support changes by level: full frame, its start, or on request; Starter may draw or say it", async () => {
  const a = step(lessons[2], "produce");
  const starter = await mount(a, { level: "l1_2" });
  assert.equal(starter.$$(".ws-frame").length, 0);
  assert.ok(starter.$$(".ws-tell").length === a.payload.structure.length);
  const core = await mount(a, { level: "l3_4" });
  assert.match(core.$(".ws-box__frame").textContent, /In Picture A, I can see that …/);
  const stretch = await mount(a, { level: "l5_6" });
  assert.equal(stretch.$(".ws-box__help").firstChild.tagName, "DETAILS", "no frame until asked");
  assert.equal(stretch.$$(".ws-tell").length, 0);
});

test("writing: state left by another activity, or damaged, opens a clean task", async () => {
  const a = step(lessons[1], "produce");
  for (const saved of [
    { evidence: "x", idea: 99, firstIdea: "a", draft: 4 },
    { answers: [{}, {}] },
    { evidence: [0, 77], parts: "no" },
  ]) {
    const c = await mount(a, { saved });
    assert.ok(c.$("[data-key=idea0]"), "mounts");
    assert.ok(c.$(".ws-write").hidden);
  }
});

// ---------- choices ----------
test("a wrong choice shows its own line; first tries, retries and hints are reported apart", async () => {
  const a = lessons[1].exit_check;
  const c = await mount(a);
  const items = a.payload.items;
  for (let i = 0; i < items.length; i++) {
    if (i === 0) {
      const wrong = items[0].options.findIndex((_, k) => k !== items[0].answer);
      c.$(`[data-key=o${wrong}]`).click();
      assert.equal(c.$(".sg-feedback").textContent, items[0].feedback[wrong]);
    }
    c.$(`[data-key=o${items[i].answer}]`).click();
    c.$("[data-key=next]").click();
  }
  c.$("[data-key=by_myself]").click();
  c.$("[data-key=finish]").click();
  assert.deepEqual(c.result.tries, { first: 2, total: 3, retries: 1, hints: 0 });
  assert.match(c.result.detail, /2 of 3 right on the first try\. You also used 1 more try/);
  c.cleanup();
});

test("choices without authored feedback get the general nudge, never an invented reason", async () => {
  const item = {
    q: "Which word fits here?",
    options: ["a", "b", "c"],
    answer: 0,
    why: "Because it fits.",
  };
  assert.equal(feedbackFor(item, 1), "");
  const c = await mount({ kind: "quiz", title: "T", payload: { items: [item] } });
  c.$("[data-key=o1]").click();
  assert.match(c.$(".sg-feedback").textContent, /Read the question again/);
  c.cleanup();
});

test("quiz: authored feedback follows the choice into the reshuffled practice round", async () => {
  const item = {
    q: "Pick a.",
    options: ["a", "b", "c"],
    answer: 0,
    why: "It is a.",
    feedback: [null, "That is b, look again.", "That is c, look again."],
  };
  const c = await mount({ kind: "quiz", title: "T", payload: { items: [item] } });
  for (let round = 0; round < 2; round++) {
    const b = c.$$(".sg-option").find((x) => x.textContent.endsWith("b"));
    b.click();
    assert.equal(c.$(".sg-feedback").textContent, item.feedback[1]);
    c.$$(".sg-option")
      .find((x) => x.textContent.endsWith("a"))
      .click();
    c.$("[data-key=next]").click();
  }
  assert.deepEqual(c.result.tries, { first: 0, total: 1, retries: 2, hints: 0 });
  c.cleanup();
});

test("the first attempt is kept when an activity is played again", () => {
  const one = { first: 1, total: 3, retries: 2, hints: 1 };
  const two = { first: 3, total: 3, retries: 0, hints: 0 };
  assert.deepEqual(mergeTries(mergeTries(undefined, one), two), { first: one, latest: two });
  assert.equal(mergeTries(undefined, undefined), undefined);
  assert.equal(
    triesText(one),
    "1 of 3 right on the first try. You also used 2 more tries and 1 hint",
  );
});

test("nothing in these activities used the network", () => assert.equal(network, 0));

test("review ledger keeps human entries and flags a lesson that changed after review", async () => {
  const { mergeReview, parseCsv, toCsv } = await import(
    "./generate-bcpss-lesson-review-ledger.mjs"
  );
  const row = { lessonId: "x", task: 'Say "hi", then\nwrite.', contentHash: "aaa" };
  const first = mergeReview(row, undefined);
  assert.equal(first.reviewState, "pending");
  const reviewed = { ...first, reviewer: "Teacher", contentAccuracy: "pass", notes: "ok, yes" };
  const [back] = parseCsv(toCsv([reviewed]));
  assert.equal(back.task, row.task);
  assert.deepEqual(
    [mergeReview(row, back).reviewState, mergeReview(row, back).notes],
    ["reviewed", "ok, yes"],
  );
  const changed = mergeReview({ ...row, contentHash: "bbb" }, back);
  assert.equal(changed.reviewState, "changed_since_review");
  assert.equal(changed.reviewer, "Teacher");
  assert.equal(
    mergeReview({ ...row, contentHash: "bbb" }, changed).reviewState,
    "changed_since_review",
  );
});

test("recording: leaving while the permission box is open does not leave the microphone on", async () => {
  let stopped = 0;
  let grant;
  Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
  Object.defineProperty(window.navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: () =>
        new Promise((ok) => {
          grant = () => ok({ getTracks: () => [{ stop: () => stopped++ }] });
        }),
    },
  });
  let started = 0;
  window.MediaRecorder = globalThis.MediaRecorder = class {
    start() {
      started++;
    }
  };
  const payload = {
    prompt: "Say it.",
    frame: "It is ___.",
    model: "It is red.",
    checklist: ["a", "b", "c"],
  };
  const c = await mount({ kind: "speak_and_record", title: "T", payload });
  assert.match(c.$(".sl-recorder").textContent, /stays on this device.*gone when you leave/);
  c.$("[data-key=record]").click();
  c.cleanup();
  grant();
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual([stopped, started], [1, 0]);
  const quiet = await mount({ kind: "speak_and_record", title: "T", payload });
  quiet.$("[data-key=spoken]").click();
  assert.ok(!quiet.$("[data-key=finish]").disabled, "a student can finish without recording");
  quiet.cleanup();
  const late = await mount({ kind: "speak_and_record", title: "T", payload });
  late.$("[data-key=record]").click();
  late.$("[data-key=spoken]").click();
  grant();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(started, 0, "choosing to say it is not undone by a late permission");
  late.cleanup();
});
