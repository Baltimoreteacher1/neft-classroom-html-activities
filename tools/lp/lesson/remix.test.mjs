// The remix scene: schema, flags, branch preview, the rules a student meets, and the student copy.
import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate } from "../../../lp/assets/strategies/lesson/engine.js";
import { LEARNERS, walk } from "../../../lp/assets/strategies/lesson/learners.js";
import { studentPaper, teacherPaper } from "../../../lp/assets/strategies/lesson/paper.js";
import {
  blankRemix,
  cleanRemix,
  flagsOf,
  leadOf,
  outcomeKey,
  previewRows,
  react,
  remixScene,
  runOf,
  sampleResponse,
  states,
  studentRemix,
} from "../../../lp/assets/strategies/lesson/remix.js";
import {
  cleanLesson,
  cleanStudent,
  compile,
  problems,
} from "../../../lp/assets/strategies/lesson/schema.js";
import { remixSample, sameTaste } from "./samples.mjs";

const sample = () => remixSample();
const rx = () => structuredClone(sample().scenes[1].remix);
const plan = (lever, n = 3) => ({ hours: 0, books: 0, stop: 0, [lever]: n });
const codes = (r) => flagsOf(r).map((f) => f.code);

test("the worked sample is clean, a draft, and has a reply for every state", () => {
  const l = sample();
  assert.equal(l.v, 2);
  assert.deepEqual(problems(l), { stop: [], ask: [] });
  assert.equal(l.teacher.approvedRev, 0);
  assert.match(l.title.en, /^Draft sample/);
  assert.equal(states(l.scenes[1].remix).length, 18);
});

test("a lesson without a remix is still version 1 and unchanged", () => {
  const old = sameTaste();
  assert.equal(old.v, 1);
  assert.deepEqual(cleanLesson(old), old);
  assert.equal(cleanLesson({ ...old, v: 2 }).v, 1);
  assert.equal(cleanLesson({ ...old, v: 3 }), null);
});

test("hostile or broken remix data is cleaned, never trusted", () => {
  for (const bad of [null, 7, "x", [], { levers: "no" }]) {
    const c = cleanRemix(bad);
    assert.equal(c.levers.length, 0);
    assert.equal(c.fresh, null);
    assert.ok(c.units >= 1 && c.units <= 6);
  }
  const c = cleanRemix({
    units: 99,
    levers: [
      { id: "a b", label: "bad id" },
      { id: "ok", label: { en: "x\u0000‮<img onerror=1>" } },
      { id: "ok", label: "duplicate" },
    ],
    listeners: [{ id: "p", name: "N" }, { id: "q" }, { id: "r" }],
    evidence: [{ id: "e", text: "t", supports: ["ok", "ghost"], addresses: ["p", "zzz"] }],
    reactions: [
      { id: "r1", listener: "p", lever: "ok", round: 9, tone: "loud", after: "kept" },
      { id: "r2", listener: "ghost", lever: "ok" },
      { id: "r3", listener: "p", lever: "ghost" },
    ],
  });
  assert.equal(c.units, 6);
  assert.deepEqual(
    c.levers.map((l) => l.id),
    ["ok"],
  );
  assert.equal(c.levers[0].label.en, "x<img onerror=1>"); // control and bidi characters go; markup is only ever text
  assert.equal(c.listeners.length, 2);
  assert.deepEqual(c.evidence[0].supports, ["ok"]);
  assert.deepEqual(c.evidence[0].addresses, ["p"]);
  assert.equal(c.reactions.length, 1);
  assert.deepEqual(
    [c.reactions[0].round, c.reactions[0].tone, c.reactions[0].after],
    [1, "open", "any"],
  );
  const huge = cleanRemix({ levers: Array.from({ length: 50 }, (_, i) => ({ id: `l${i}` })) });
  assert.equal(huge.levers.length, 4);
});

test("a malformed remix scene cannot stop a lesson from loading", () => {
  const l = cleanLesson({
    id: "x",
    scenes: [{ id: "s", kind: "remix", remix: "nope", prompt: "p" }],
  });
  assert.equal(l.scenes[0].remix.levers.length, 0);
  assert.ok(problems(l).stop.some((p) => p.code === "rmxLevers"));
});

test("the lead choice is the one with most units; ties and empty plans lead nowhere", () => {
  const r = rx();
  assert.equal(leadOf(r, { hours: 2, books: 1 }), "hours");
  assert.equal(leadOf(r, { hours: 1, books: 1, stop: 1 }), "");
  assert.equal(leadOf(r, {}), "");
  assert.equal(leadOf(r, { hours: -4, books: 99 }), "books");
});

test("a reply depends only on structured choices, never on the student's words", () => {
  const r = rx();
  const m = { round: 1, listener: "pa", plan: plan("hours"), evidence: "e1" };
  const a = react(r, { ...m, note: "" });
  const b = react(r, { ...m, note: "because evidence therefore equity ".repeat(40) });
  const c = react(r, { ...m, note: "ʃɛ θɪŋk ɪt iz gud" });
  assert.equal(a.reaction.id, b.reaction.id);
  assert.equal(a.reaction.id, c.reaction.id);
  assert.equal(a.reaction.tone, "met");
  assert.equal(a.cite.id, "e1");
  assert.equal(a.addressed, true);
  assert.equal(react(r, { ...m, listener: "pb" }).addressed, false);
});

test("every hold names what stops the listener", () => {
  const r = rx();
  const ok = { round: 1, listener: "pa", plan: plan("hours"), evidence: "e1" };
  assert.equal(react(r, { ...ok, plan: plan("hours", 2) }).hold, "units");
  assert.equal(react(r, { ...ok, plan: { hours: 1, books: 1, stop: 1 } }).hold, "tie");
  assert.equal(react(r, { ...ok, listener: "zz" }).hold, "listener");
  assert.equal(react(r, { ...ok, evidence: "" }).hold, "pick");
  assert.equal(react(r, { ...ok, evidence: "e2" }).hold, "evidence");
  assert.equal(react(r, { ...ok, evidence: "n1" }).hold, "pick"); // new evidence has not arrived in round 1
  r.reactions = [];
  assert.equal(react(r, ok).hold, "none");
});

test("round 2 reads keep and revise, and new evidence can be cited", () => {
  const r = rx();
  const first = plan("hours");
  const two = { round: 2, listener: "pb", first, plan: first, decision: "keep", evidence: "e1" };
  const kept = react(r, two);
  assert.equal(kept.after, "kept");
  assert.equal(kept.reaction.round, 2);
  assert.equal(react(r, { ...two, decision: "revise" }).hold, "same");
  assert.equal(react(r, { ...two, plan: plan("books") }).hold, "kept");
  assert.equal(react(r, { ...two, decision: "" }).hold, "decision");
  const revised = react(r, { ...two, decision: "revise", plan: plan("books"), evidence: "n1" });
  assert.equal(revised.after, "revised");
  assert.equal(revised.fresh, true);
  assert.equal(revised.reaction.tone, "met");
  assert.equal(revised.reaction.because.en, "You revised the plan after the new evidence.");
});

test("flag: missing shape", () => {
  const f = codes(cleanRemix(blankRemix()));
  for (const c of ["evidence", "fresh", "blank"]) assert.ok(f.includes(c), c);
  const one = cleanRemix({
    levers: [{ id: "a", label: "A" }],
    listeners: [{ id: "p", name: "P" }],
  });
  assert.ok(codes(one).includes("levers") && codes(one).includes("listeners"));
});

test("flag: a plan with no listener reaction", () => {
  const r = rx();
  r.reactions = r.reactions.filter(
    (x) => !(x.listener === "pb" && x.lever === "books" && x.round === 1),
  );
  const f = flagsOf(r).filter((x) => x.code === "noReaction");
  assert.deepEqual(
    f.map((x) => [x.listener, x.lever, x.round]),
    [["pb", "books", 1]],
  );
  assert.equal(f[0].sev, "stop");
  assert.ok(
    problems(
      cleanLesson({
        ...sample(),
        scenes: [sample().scenes[0], { ...sample().scenes[1], remix: r }],
      }),
    ).stop.some((p) => p.code === "rmxNoReaction"),
  );
});

test("flag: two replies that can both fire with opposite outcomes", () => {
  const r = rx();
  const dup = { ...r.reactions[0], id: "r99", tone: "open" };
  r.reactions.push(dup);
  const f = flagsOf(r).filter((x) => x.code === "conflict");
  assert.equal(f.length, 1);
  assert.deepEqual([f[0].a, f[0].b], ["r1", "r99"]);
  r.reactions.at(-1).tone = r.reactions[0].tone;
  assert.ok(codes(r).includes("overlap") && !codes(r).includes("conflict"));
  // A reply for "any" in round 2 overlaps one for "kept".
  const s = rx();
  s.reactions.push({
    ...s.reactions[1],
    id: "r98",
    after: "any",
    tone: s.reactions[1].tone === "met" ? "open" : "met",
  });
  assert.ok(codes(s).includes("conflict"));
});

test("flag: a concern no evidence can address", () => {
  const r = rx();
  for (const e of [...r.evidence, r.fresh]) e.addresses = e.addresses.filter((x) => x !== "pa");
  assert.deepEqual(
    flagsOf(r)
      .filter((x) => x.code === "concern")
      .map((x) => x.listener),
    ["pa"],
  );
});

test("flag: an expected outcome no plan reaches", () => {
  const r = rx();
  r.outcomes.push({ id: "o9", label: { en: "Nobody reaches this" } });
  assert.deepEqual(
    flagsOf(r)
      .filter((x) => x.code === "outcome")
      .map((x) => x.outcome),
    ["o9"],
  );
  // A reply that points at an outcome but sits on a plan no evidence backs does not reach it.
  const s = rx();
  s.evidence = s.evidence.filter((e) => e.id !== "e2");
  s.fresh.supports = ["stop"];
  assert.ok(flagsOf(s).some((x) => x.code === "outcome" && x.outcome === "o2"));
  assert.ok(flagsOf(s).some((x) => x.code === "noEvidence" && x.lever === "books"));
});

test("flag: a fact that supports no claim", () => {
  const r = rx();
  r.evidence[1].supports = [];
  assert.deepEqual(
    flagsOf(r)
      .filter((x) => x.code === "fact")
      .map((x) => x.evidence),
    ["e2"],
  );
});

test("the preview shows each listener's reply for each plan, before and after the new evidence", () => {
  const rows = previewRows(rx());
  assert.equal(rows.length, 18);
  const row = (l, lever, round, after) =>
    rows.find(
      (x) => x.listener === l && x.lever === lever && x.round === round && x.after === after,
    );
  assert.equal(row("pa", "hours", 1, "any").reaction.tone, "met");
  assert.equal(row("pb", "hours", 1, "any").reaction.tone, "open");
  assert.equal(row("pb", "books", 2, "revised").cite.id, "n1"); // the new evidence is shown when it backs the plan
  assert.equal(row("pa", "hours", 2, "kept").cite.id, "e1");
  const r = rx();
  r.reactions = r.reactions.slice(1);
  assert.equal(previewRows(r).filter((x) => !x.reaction).length, 1);
});

test("the student copy keeps replies and leaves out expected outcomes and the outcome behind each reply", () => {
  const student = compile(sample());
  const s = student.scenes[1];
  assert.equal(s.remix.outcomes, undefined);
  assert.ok(s.remix.reactions.every((x) => !("outcome" in x)));
  assert.equal(s.teacher, undefined);
  assert.ok(!JSON.stringify(student).includes("Ms. Ortega hears that"));
  assert.deepEqual(studentRemix(sample().scenes[1].remix), s.remix);
  const back = cleanStudent(JSON.parse(JSON.stringify(student)));
  assert.equal(back.scenes[1].remix.reactions.length, 18);
  assert.equal(studentPaper(student).includes("Ms. Ortega hears that"), false);
  assert.match(
    teacherPaper(sample(), (k) => k),
    /Ms. Ortega hears that/,
  );
});

test("a run counts as done only when both replies fired", () => {
  const student = compile(sample());
  const scene = student.scenes[1];
  const done = sampleResponse(scene.remix, "revises");
  assert.equal(runOf(scene.remix, done).done, true);
  assert.equal(evaluate(student, scene, done).done, true);
  assert.equal(evaluate(student, scene, { ...done, second: undefined }).done, false);
  assert.equal(evaluate(student, scene, {}).done, false);
  assert.equal(
    evaluate(student, scene, { first: { plan: plan("hours"), evidence: "e2", listener: "pa" } })
      .done,
    false,
  );
});

test("sample learners finish a lesson that holds a remix", () => {
  const full = sample();
  const student = compile(full);
  for (const who of LEARNERS) {
    const r = walk(who, student, full);
    assert.equal(r.finished, true, who);
  }
});

test("outcomes list the replies that reach them", () => {
  const k = outcomeKey(rx());
  assert.equal(k.length, 3);
  assert.ok(k.every((x) => x.replies.length > 0));
});

test("a new remix scene is incomplete until it is filled in", () => {
  const l = cleanLesson({ id: "n", mode: "linear", scenes: [remixScene()] });
  assert.equal(l.v, 2);
  assert.ok(problems(l).stop.length > 0);
});
