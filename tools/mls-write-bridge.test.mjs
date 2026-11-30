// Math -> Writing handoff (access-practice-lab/src/bridge/, src/views/write-from-math.js, docs/math-literacy/writing-bridge.md).
// The contract: a handoff carries ids and a short answer only, every field is allowlisted, the writing page rebuilds the problem
// from the lab's own content and re-checks the answer, and "Back to the math" is rebuilt from validated fields.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const LAB = new URL("../access-practice-lab/", import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, LAB), "utf8"));
// content.js fetches /access-practice-lab/content/...; serve those reads from disk.
globalThis.fetch = async (url) => {
  const path = String(url)
    .replace(/^\/access-practice-lab\//, "")
    .split("?")[0];
  try {
    const body = readFileSync(new URL(path, LAB), "utf8");
    return { ok: true, status: 200, json: async () => JSON.parse(body) };
  } catch {
    return { ok: false, status: 404, json: async () => ({}) };
  }
};

const W = await import("../access-practice-lab/src/bridge/math-write.js");
const L = await import("../access-practice-lab/src/bridge/math-write-links.js");
const Facts = await import("../access-practice-lab/src/bridge/math-write-facts.js");
const View = await import("../access-practice-lab/src/views/write-from-math.js");
const { fluencyHref } = await import("../access-practice-lab/src/mls/fluency-launch.js");
const { fluencyForGrade, studioSkillsForFluency } = await import(
  "../access-practice-lab/src/mls/fluency-map.js"
);
const { mergeSkill } = await import("../access-practice-lab/src/mls/merge.js");
const { checkTyped } = await import("../access-practice-lab/src/mls/engines-b.js");
const FP = await import("../access-practice-lab/src/mls/fluency-problems.js");
const { questionEs } = await import("../math/fluency-lab/question-es.js");
const { languageProfile } = await import("../math/fluency-lab/language-terms.js");
const { investigationFor } = await import("../math/fluency-lab/investigations/registry.js");
const { ALL_SKILLS } = await import("../math/fluency-lab/problem-bank.js");
const { makeI18n } = await import("../access-practice-lab/src/i18n.js");
const { toHtml } = await import("../access-practice-lab/src/util.js");
const { analyzeResponse } = await import("../access-practice-lab/src/lang/analyze.js");
const { BASE } = await import("../access-practice-lab/src/util.js");
const { generate } = await import("../access-practice-lab/src/mls/families.js");

const inventory = read("content/mls/inventory.json").skills;
const authored = new Map();
for (let g = 1; g <= 8; g++)
  for (const s of read(`content/mls/skills/g${g}.json`).skills) authored.set(s.id, s);
const SKILLS = inventory
  .filter((s) => authored.has(s.id))
  .map((s) => mergeSkill(s, authored.get(s.id)));
const skill = (id) => SKILLS.find((s) => s.id === id);
const fluencyDeps = {
  ...FP,
  validateAnswer: (a, item) => FP.validateAnswer(a, item),
  questionEs,
  languageProfile,
  investigationFor,
};
const writing = read("content/studio/writing.json");

const mls = {
  src: "mls",
  skill: "g6.ratios",
  seed: 7,
  level: 2,
  move: "explain",
  support: "standard",
  lang: "en",
  from: "skill",
};
const flu = {
  src: "fluency",
  skill: "ratios",
  grade: 6,
  seed: 12,
  item: 3,
  level: 2,
  move: "justify",
  support: "more",
  lang: "bi",
  from: "practice",
  answer: "30",
};

test("the bridge lives at the lab's own path", () => {
  assert.equal(W.LAB, BASE);
});

test("build, encode and parse round-trip for both sources", () => {
  for (const input of [
    mls,
    { ...mls, from: "learn:reading-lab", ctx: "kitchen", answer: "18" },
    flu,
    { ...flu, studio: "g6.ratios", count: 5 },
  ]) {
    const h = W.buildHandoff(input);
    assert.ok(h, JSON.stringify(input));
    const token = W.encodeHandoff(h);
    assert.ok(token.length > 0 && token.length <= W.MAX_TOKEN);
    assert.deepEqual(W.parseHandoff(token), h);
    assert.equal(W.handoffHash(W.parseHandoff(token)), W.handoffHash(h));
  }
});

test("links are an allowlist: hostile or malformed fields reject the whole handoff", () => {
  const good = W.encodeHandoff(W.buildHandoff(mls));
  const bad = [
    `${good}&evil=1`, // unknown field
    `${good}&seed=8`, // repeated field
    good.replace("skill=g6.ratios", "skill=g6.ratios%3Cscript%3E"),
    good.replace("skill=g6.ratios", "skill=..%2F..%2Fadmin"),
    good.replace("from=skill", "from=javascript%3Aalert(1)"),
    good.replace("from=skill", "from=learn%3A..%2F..%2Fx"),
    good.replace("from=skill", "from=learn"),
    good.replace("move=explain", "move=rewrite"),
    good.replace("lang=en", "lang=fr"),
    good.replace("support=standard", "support=max"),
    good.replace("seed=7", "seed=0"),
    good.replace("seed=7", "seed=99999999999"),
    good.replace("level=2", "level=4"),
    good.replace("v=1", "v=2"),
    `${good}&answer=%3Cimg%20src%3Dx%3E`,
    `${good}&answer=${"1".repeat(25)}`,
    `${good}&answer=%22onmouseover%3D`,
    `${good}&answer=a%0Ab`,
    `${good}&grade=5`, // grade does not match g6
    `${good}&item=2`, // a fluency-only field on a studio handoff
    `${good}&ctx=Kitchen`,
    "a".repeat(W.MAX_TOKEN + 1),
    "",
  ];
  for (const t of bad) assert.equal(W.parseHandoff(t), null, t);
  for (const t of [42, null, undefined, {}]) assert.equal(W.parseHandoff(t), null);
  // Fluency rules: stage allowlist, item range, count choices, studio shape, no ctx.
  const f = W.encodeHandoff(W.buildHandoff(flu));
  for (const t of [
    f.replace("from=practice", "from=model"),
    f.replace("item=3", "item=12"),
    `${f}&count=4`,
    `${f}&studio=x.y`,
    `${f}&ctx=store`,
    f.replace("grade=6", "grade=9"),
  ])
    assert.equal(W.parseHandoff(t), null, t);
  // "Report an investigation" only from an investigation.
  assert.equal(W.buildHandoff({ ...mls, move: "investigate" }), null);
  assert.ok(W.buildHandoff({ ...mls, move: "investigate", from: "learn:modeling-workshop" }));
  // The builder drops an answer it cannot carry instead of carrying it.
  assert.equal(W.buildHandoff({ ...mls, answer: "<b>18</b>" }).answer, undefined);
});

test("the write link opens the right room and the return link rebuilds the exact math route", () => {
  for (const g of [1, 3, 6, 8]) {
    const id = SKILLS.find((s) => s.grade === g).id;
    const h = W.buildHandoff({ ...mls, skill: id, seed: 4294967295, answer: "3/4" });
    const href = W.writeHref(h);
    const url = new URL(href, "https://x.test");
    assert.ok(url.pathname.startsWith(`${W.LAB}/write`));
    assert.deepEqual(W.parseHandoff(url.searchParams.get("math")), h);
    if (g <= 2) {
      assert.equal(url.searchParams.get("tab"), "quick");
      assert.equal(url.searchParams.get("grades"), g === 1 ? "1" : "2-3");
    } else {
      const t = W.parseTaskId(url.pathname.split("/").pop());
      assert.equal(t.template, W.templateIdFor(h));
      assert.equal(t.hash, W.handoffHash(h));
      assert.equal(url.searchParams.get("grades"), g <= 5 ? "4-5" : "6-8");
    }
    assert.equal(
      W.returnHref(h),
      `${W.LAB}/math-literacy/skill/${id.replace(".", "-")}?support=standard&level=2&seed=4294967295`,
    );
  }
  const play = W.buildHandoff({ ...mls, from: "play:auto" });
  assert.equal(
    W.returnHref(play),
    `${W.LAB}/math-literacy/play/g6-ratios/auto?support=standard&level=2&seed=7`,
  );
  assert.equal(W.returnHref(null), `${W.LAB}/math-literacy`);
  assert.deepEqual(W.parseTaskId("wrt-math-explain-35-abc"), {
    template: "wrt-math-explain-35",
    move: "explain",
    band: "3-5",
    hash: "abc",
  });
  for (const id of [
    "wrt-math-explain-12",
    "wrt-math-hack-35",
    "wrt-math-explain-35-ABC",
    "wrt-mulch-cer",
  ])
    assert.equal(W.parseTaskId(id), null, id);
});

test("the fluency return link is the same link the Fluency Lab view builds", () => {
  let n = 0;
  for (let grade = 0; grade <= 8; grade++)
    for (const s of fluencyForGrade(grade)) {
      const studio = studioSkillsForFluency(grade, s.id)[0] || "";
      for (const opts of [
        { support: "extension", level: 3, lang: "es", seed: 99, count: 5 },
        { support: "more", level: 1, lang: "en", seed: 1 },
      ]) {
        const h = W.buildHandoff({
          src: "fluency",
          skill: s.id,
          grade,
          item: 0,
          move: "explain",
          from: "practice",
          studio,
          ...opts,
        });
        assert.ok(h, `${grade}:${s.id}`);
        assert.equal(
          W.returnHref(h),
          fluencyHref(grade, s.id, { ...opts, studio, stage: "practice" }),
          `${grade}:${s.id}`,
        );
        n++;
      }
    }
  assert.ok(n > 100, `checked ${n}`);
});

test("every move has a 3-5 and a 6-8 template and a K-2 variant, with frames for every band and language", () => {
  const mm = writing.mathMoves;
  const ids = new Set(writing.tasks.map((t) => t.id));
  const KLU = ["Narrate", "Inform", "Explain", "Argue"];
  for (const move of W.MOVES) {
    for (const band of ["3-5", "6-8"]) {
      const t = mm.templates.find((x) => x.move === move && x.band === band);
      assert.ok(t, `${move} ${band}`);
      assert.equal(t.id, `wrt-math-${move}-${band === "3-5" ? "35" : "68"}`);
      assert.ok(!ids.has(t.id));
      assert.equal(t.keyUse, W.MOVE_KLU[move]);
      assert.ok(KLU.includes(t.keyUse));
      for (const k of ["title", "titleEs", "scenario", "scenarioEs", "prompt", "promptEs"])
        assert.ok(t[k]?.length > 10, `${t.id} ${k}`);
      assert.ok(
        t.organizer.length >= 3 &&
          t.organizer.length <= 5 &&
          t.organizer.every((o) => o.id && o.label && o.hint),
      );
      assert.ok(
        t.successCriteria.length >= 3 &&
          t.vocab.length >= 3 &&
          t.vocab.every((v) => v.term && v.def && v.es),
      );
      assert.ok(t.teacher.lookFor.length && t.teacher.commonIssues.length);
      assert.ok(
        t.revisionPrompts.every(
          (r) =>
            ["evidence", "reasoning", "cohesion", "precision", "sentence"].includes(r.focus) &&
            r.prompt,
        ),
      );
      const bank = t.stages.supported.bank.length;
      assert.ok(bank >= 6 && bank <= 12, `${t.id} bank`);
      const words = t.stages.guided.model.split(/\s+/).length;
      assert.ok(words >= 50 && words <= (band === "3-5" ? 130 : 160), `${t.id} model ${words}`);
      if (band === "3-5")
        assert.ok(
          t.expected.minWords >= 25 && t.expected.maxWords <= 140 && t.expected.paragraphs === 1,
        );
      for (const sup of W.SUPPORTS) {
        const f = t.frames[sup];
        assert.ok(f.en.length >= 3 && f.en.length === f.es.length, `${t.id} ${sup}`);
        for (const [i, line] of f.en.entries()) {
          assert.ok(line.includes("___") && f.es[i].includes("___"), `${t.id} ${sup} ${line}`);
          assert.notEqual(line, f.es[i]);
        }
      }
    }
    const e = mm.early.find((x) => x.move === move);
    assert.ok(
      e && e.id === `wrt-math-${move}-k2` && e.say.en && e.say.es && e.write.en && e.write.es,
      move,
    );
    for (const sup of W.SUPPORTS)
      assert.ok(
        e.frames[sup].en.length >= 2 && e.frames[sup].en.length === e.frames[sup].es.length,
        `${e.id} ${sup}`,
      );
  }
  // No usted forms in student-facing Spanish (repo Spanish style: tú with students).
  assert.doesNotMatch(JSON.stringify(mm), /\busted(es)?\b/i);
});

test("every Studio skill rebuilds facts the writer can use, and the answer is re-checked, never trusted", () => {
  for (const s of SKILLS)
    for (const seed of [1, 2]) {
      const h = W.buildHandoff({ ...mls, skill: s.id, seed });
      const facts = Facts.factsFromMls(s, h, checkTyped);
      assert.ok(facts.ask.en, `${s.id} ask`);
      assert.ok(facts.vocab.length >= 3 && facts.vocab.length <= 6, `${s.id} vocab`);
      const moves = Facts.movesFor(facts);
      assert.equal(moves[0], "explain");
      if (facts.errorCase) assert.ok(moves.includes("error"));
      if (moves.includes("graph")) assert.ok(Facts.GRAPH_KINDS.has(facts.representation.kind));
    }
  const s = skill("g6.ratios");
  const p = generate(s.familyId, s.params, { seed: 7, level: 2, ctx: s.contexts[0] });
  const right = Facts.factsFromMls(
    s,
    W.buildHandoff({ ...mls, answer: p.answer.value }),
    checkTyped,
  );
  assert.equal(right.answer.checked, "correct");
  const wrong = Facts.factsFromMls(s, W.buildHandoff({ ...mls, answer: "999" }), checkTyped);
  assert.deepEqual(wrong.answer, { text: "999", checked: "not-yet" });
  assert.deepEqual(
    Object.keys(wrong.answer).sort(),
    ["checked", "text"],
    "the right answer is never added",
  );
  assert.ok(Facts.movesFor(right).includes("justify"));
});

test("Fluency Lab items: facts, re-checked answers and finish-screen links", () => {
  let n = 0;
  for (const s of ALL_SKILLS.filter((_x, i) => i % 3 === 0)) {
    const item = FP.practiceProblem(s, (5 + 2) >>> 0, 2);
    const links = L.fluencyWriteLinks({
      grade: s.grade,
      sourceId: s.id,
      seed: 5,
      index: 2,
      level: 2,
      support: "standard",
      lang: "es",
      item,
    });
    if (!links.length) continue; // a source id the contract cannot carry
    for (const l of links) {
      const url = new URL(l.href, "https://x.test");
      const h = W.parseHandoff(url.searchParams.get("math"));
      assert.ok(h, l.href);
      const facts = Facts.factsFromFluency(h, fluencyDeps);
      assert.ok(facts.ask.en, `${s.grade}:${s.id}`);
      if (h.answer) assert.equal(facts.answer.checked, "correct", `${s.grade}:${s.id} ${h.answer}`);
      assert.ok(Facts.movesFor(facts).includes(h.move), `${s.grade}:${s.id} ${h.move}`);
      n++;
    }
  }
  assert.ok(n > 40, `checked ${n}`);
  const inv = L.fluencyWriteLinks({
    grade: 7,
    sourceId: "unit-rate",
    seed: 1,
    level: 2,
    support: "standard",
    lang: "en",
    stage: "investigate",
  });
  assert.deepEqual(
    inv.map((l) => l.move),
    ["explain", "investigate"],
  );
  const h = W.parseHandoff(new URL(inv[1].href, "https://x.test").searchParams.get("math"));
  assert.ok(Facts.factsFromFluency(h, fluencyDeps).investigation.title[0]);
});

test("the writing task carries the problem, the evidence cards, the routines and the return link; feedback runs deterministically", async () => {
  const s = skill("g6.ratios");
  const right = generate(s.familyId, s.params, { seed: 7, level: 2, ctx: s.contexts[0] }).answer
    .value;
  const h = W.buildHandoff({ ...mls, answer: right });
  const href = W.writeHref(h);
  const url = new URL(href, "https://x.test");
  const id = url.pathname.split("/").pop();
  const { task } = await View.mathTask(id, url.search);
  assert.equal(task.id, id);
  assert.equal(task.keyUse, "Explain");
  assert.equal(task.sources[0].title, "The problem");
  assert.ok(task.sources[0].text.join(" ").includes(Facts.factsFromMls(s, h, checkTyped).ask.en));
  assert.ok(
    task.sourceTerms.length >= 3 && task.vocab.length >= 3 && task.stages.guided.frames.length >= 2,
  );
  const I = makeI18n("en");
  const out = toHtml(await View.mathEvidenceHTML(I, task, "guided"));
  assert.ok(out.includes(`href="${W.returnHref(h).replaceAll("&", "&amp;")}"`), "Back to the math");
  assert.ok(out.includes(`data-insert="My answer is ${right} because`));
  assert.ok(out.includes("Math language routines") && out.includes("I used ___ because ___."));
  assert.ok(
    !toHtml(await View.mathEvidenceHTML(I, task, "independent")).includes("Math language routines"),
  );
  // A token for a different problem cannot be grafted onto this route.
  const other = W.encodeHandoff(W.buildHandoff({ ...mls, seed: 8 }));
  const grafted = (await View.mathTask(id, `?math=${encodeURIComponent(other)}`)).task;
  assert.equal(grafted.math.h, null);
  assert.ok(
    toHtml(await View.mathEvidenceHTML(I, grafted, "guided")).includes("Start from a math problem"),
  );
  assert.equal(await View.mathTask("wrt-mulch-cer", ""), null);
  // The Writing Studio's own feedback engine applies, with the move's Key Language Use.
  const text =
    "First I found the units. The tape has 7 equal units because 3 + 4 = 7, so each unit is 6. My answer is 18 cups of flour.";
  const a1 = analyzeResponse(text, {
    keyUse: task.keyUse,
    sourceTerms: task.sourceTerms,
    wordBank: task.stages.supported.bank,
    expected: task.expected,
  });
  const a2 = analyzeResponse(text, {
    keyUse: task.keyUse,
    sourceTerms: task.sourceTerms,
    wordBank: task.stages.supported.bank,
    expected: task.expected,
  });
  assert.deepEqual(JSON.parse(JSON.stringify(a1)), JSON.parse(JSON.stringify(a2)));
  assert.ok(a1.purpose.moves.some((m) => m.id === "cause" && m.present));
});

test("K-2: say it first, then write, in the quick-write room's own controls", async () => {
  const h = W.buildHandoff({ ...mls, skill: "g1.count", support: "more", lang: "es", answer: "6" });
  const page = await View.earlyMathPage(makeI18n("en"), {}, { writing: {} }, W.encodeHandoff(h));
  const out = toHtml(page.html);
  for (const hook of [
    'data-quick="math-',
    "data-quick-draft",
    "data-quick-start",
    "data-quick-save",
    "Say it first",
    "data-say=",
  ])
    assert.ok(out.includes(hook), hook);
  // Dictation is optional: the talk button where the browser can listen, a note otherwise; typing always works.
  assert.ok(out.includes('data-dictate="wrt-quick"') || out.includes("dict-note"));
  assert.ok(out.includes(`href="${W.returnHref(h).replaceAll("&", "&amp;")}"`));
  assert.ok(out.includes("/twr/because-but-so?grades=1"));
  assert.ok(out.includes('lang="es"'), "Spanish glosses when the learner chose Spanish");
  assert.equal(
    await View.earlyMathPage(
      makeI18n("en"),
      {},
      { writing: {} },
      W.encodeHandoff(W.buildHandoff(mls)),
    ),
    null,
  );
});
