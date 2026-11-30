// Word Problem Lab unit tests: every skill has word problems, answers re-verify independently, Spanish exists, spans are sound,
// the launch sanitizer rejects hostile input, and written-response guidance exists for all five levels in both languages.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  applyTool,
  BAND_FOR_LEVEL,
  checkAnswer,
  compareMarks,
  getWordProblems,
  hasWordProblems,
  parseNumber,
  responseGuidance,
  STEPS,
  STRATEGIES,
  strongResponse,
  tokenize,
  WORD_SKILL_IDS,
  wordsHref,
  wordsLaunch,
  workedExample,
} from "../access-practice-lab/src/mls/wordlab.js";
import { inventoryIds, verifyProblem } from "./mls-wordlab-verify.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ids = inventoryIds();
const skills = new Map();
for (let g = 0; g <= 8; g++) {
  const file = JSON.parse(
    readFileSync(join(ROOT, `access-practice-lab/content/mls/skills/g${g}.json`), "utf8"),
  );
  for (const s of file.skills) skills.set(s.id, s);
}

test("every Studio skill has word problems and nothing else does", () => {
  assert.equal(ids.length, 95);
  assert.deepEqual([...WORD_SKILL_IDS].sort(), [...ids].sort());
  for (const id of ids) assert.ok(hasWordProblems(id), id);
});

test("every skill has at least 4 distinct problems across seeds", () => {
  for (const id of ids) {
    const texts = new Set();
    for (let seed = 1; seed <= 8; seed++)
      for (const p of getWordProblems(id, seed, 4)) texts.add(p.text);
    assert.ok(texts.size >= 4, `${id} has ${texts.size}`);
  }
});

test("for 30 seeds every answer re-verifies independently and every problem is sound", () => {
  const bad = [];
  for (const id of ids)
    for (let seed = 1; seed <= 30; seed++)
      for (const p of getWordProblems(id, seed, 4))
        for (const m of verifyProblem(p)) bad.push(`${id} seed ${seed} #${p.index}: ${m}`);
  assert.deepEqual(bad.slice(0, 10), []);
});

test("problems are deterministic and the next seed changes them", () => {
  const a = getWordProblems("g6.percents", 11, 4);
  assert.deepEqual(
    a.map((p) => p.text),
    getWordProblems("g6.percents", 11, 4).map((p) => p.text),
  );
  const b = getWordProblems("g6.percents", 12, 4);
  assert.ok(a.filter((p) => b.some((q) => q.text === p.text)).length <= 1);
});

test("every problem has Spanish, a question span holding the question sentence, and spans inside the text", () => {
  for (const id of ids) {
    for (const p of getWordProblems(id, 3, 4)) {
      assert.ok(p.textEs && p.textEs !== p.text, `${id} Spanish`);
      for (const [text, spans] of [
        [p.text, p.spans],
        [p.textEs, p.spansEs],
      ]) {
        const q = spans.question[0];
        assert.equal(spans.question.length, 1);
        const sentence = text.slice(q.start, q.end);
        assert.ok(sentence.endsWith("?") && text.trimEnd().endsWith("?"), `${id}: "${sentence}"`);
        assert.ok(!sentence.slice(0, -1).includes("?"), "the question span is one sentence");
        for (const list of Object.values(spans))
          for (const s of list) assert.ok(s.start >= 0 && s.end <= text.length && s.start < s.end);
      }
    }
  }
});

test("no problem states its own answer", () => {
  for (const id of ids)
    for (let seed = 1; seed <= 10; seed++)
      for (const p of getWordProblems(id, seed, 4)) {
        if (p.answer.kind === "number") {
          const written = (p.text.match(/\d[\d,]*(?:\.\d+)?(?:\/\d+)?/g) || [])
            .map((t) => parseNumber(t))
            .filter(Boolean);
          assert.ok(
            !written.some(
              (v) =>
                `${v.n}/${v.d}` ===
                (p.answer.value.includes("/") ? p.answer.value : `${p.answer.value}/1`),
            ),
            `${id}: ${p.text}`,
          );
        }
        assert.ok(!/answer is|the answer/i.test(p.text), p.text);
      }
});

test("the checker takes equal forms and rejects wrong and malformed input without showing anything", () => {
  const p = getWordProblems("g1.addsub", 2, 1)[0];
  assert.equal(p.check(p.answer.value).ok, true);
  assert.equal(p.check(`${p.answer.value} ${p.answer.unit?.en ?? ""}`).ok, true);
  assert.deepEqual(p.check("").reason, "empty");
  assert.deepEqual(p.check("banana").reason, "format");
  assert.equal(p.check(String(Number(p.answer.value) + 1)).ok, false);
  assert.equal(checkAnswer(p, "7,7").ok, false);
  for (const [text, n, d] of [
    ["3/4", 3, 4],
    ["0.75", 3, 4],
    ["75%", 75, 1],
    ["$4.50", 9, 2],
    ["2 1/2", 5, 2],
    ["-3", -3, 1],
    ["1,200", 1200, 1],
  ]) {
    const v = parseNumber(text);
    assert.deepEqual([v.n, v.d], [n, d], text);
  }
  assert.equal(parseNumber("1/0"), null);
});

test("a worked example has different numbers and the same kind", () => {
  for (const id of ["g3.muldiv", "g6.percents", "g8.pythagorean", "g1.compare"]) {
    for (const p of getWordProblems(id, 5, 3)) {
      const ex = workedExample(p);
      assert.equal(ex.kind, p.kind);
      assert.notEqual(ex.text, p.text);
      assert.equal(verifyProblem(ex).length, 0);
    }
  }
});

test("launch links are an allowlist and reject hostile input", () => {
  assert.equal(wordsLaunch("g9.nothing"), null);
  assert.equal(wordsLaunch("../../etc/passwd"), null);
  assert.equal(wordsLaunch({ toString: () => "g6.percents" }), null);
  assert.equal(wordsHref("javascript:alert(1)"), "");
  const c = wordsLaunch("g6-percents", {
    n: "999",
    seed: "-1",
    band: "9",
    lang: "fr",
    support: "<script>",
    item: "x",
    extra: "1",
  });
  assert.deepEqual(c, {
    skillId: "g6.percents",
    n: 4,
    seed: 1,
    band: 3,
    lang: "en",
    support: "standard",
    item: 0,
  });
  assert.equal(wordsLaunch("g6.percents", { seed: "4294967296" }).seed, 1);
  assert.equal(wordsLaunch("g6.percents", { seed: "4294967295" }).seed, 4294967295);
  assert.equal(wordsLaunch("g6.percents", { n: 8, item: 7 }).item, 7);
  assert.equal(wordsLaunch("g6.percents", { n: 3, item: 7 }).item, 0);
  assert.equal(wordsLaunch("g6.percents", { support: "more" }).band, 2);
  assert.equal(wordsLaunch("g6.percents", ["a"]).seed, 1);
  assert.equal(wordsLaunch("g6.percents", { __proto__: { seed: 9 } }).seed, 1);
  assert.equal(
    wordsHref("g6.percents", { n: 6, seed: 9, band: 4, lang: "bi", support: "extension", item: 2 }),
    "/access-practice-lab/math-literacy/words/g6-percents?n=6&seed=9&band=4&lang=bi&support=extension&item=2",
  );
  assert.ok(!wordsHref("g6.percents", { seed: '"><img src=x>' }).includes("<"));
});

test("written-response guidance exists for all five levels in English and Spanish for every skill", () => {
  assert.deepEqual(BAND_FOR_LEVEL, { 1: "1-2", 2: "1-2", 3: "3-4", 4: "3-4", 5: "5-6" });
  for (const id of ids) {
    const skill = skills.get(id);
    for (let level = 1; level <= 5; level++) {
      const g = responseGuidance(skill, level);
      assert.equal(g.level, level);
      assert.ok(
        g.name.en &&
          g.name.es &&
          g.what.en &&
          g.what.es &&
          g.prompt.en &&
          g.prompt.es &&
          g.note.en &&
          g.note.es,
        `${id} L${level} text`,
      );
      assert.ok(g.checklist.length >= 3, `${id} L${level} checklist`);
      for (const x of [
        ...g.checklist,
        ...g.frames,
        ...g.wordBank,
        ...g.connectors,
        ...g.criteria,
        ...g.precision,
        ...g.paragraph.flatMap((q) => [q.part, q.frame]),
      ])
        assert.ok(x.en && x.es, `${id} L${level} bilingual`);
      const bank = g.wordBank.map((w) => w.en);
      if (level <= 2) assert.ok(g.wordBank.length >= 4, `${id} L${level} word bank`);
      if (level === 1) assert.ok(g.picture && g.frames.length === 1);
      if (level === 2) assert.ok(g.frames.length >= 3);
      if (level === 3)
        assert.ok(
          g.connectors.some((c) => c.en === "because") &&
            g.frames.some((f) => /because/.test(f.en)),
        );
      if (level === 4)
        assert.deepEqual(
          g.paragraph.map((q) => q.part.en),
          ["Claim", "Evidence", "Reasoning"],
        );
      if (level === 5) assert.ok(g.criteria.length >= 4 && g.precision.length >= 4);
      if (level <= 4)
        assert.ok(
          skill.vocab.some((v) => bank.includes(v.term)) ||
            g.frames.some((f) => skill.vocab.some((v) => f.en.includes(v.term))),
          `${id} L${level} uses the skill's words`,
        );
      const own = (t) => skill.vocab.reduce((x, v) => x.split(v.term).join(""), t);
      for (const f of [...g.frames, ...g.paragraph.map((q) => q.frame)])
        assert.ok(!/\d/.test(own(f.en)), `${id} frames hold no numbers: ${f.en}`);
    }
    const strong = strongResponse(skill);
    assert.ok(strong.items.length >= 5 && strong.items.every((i) => i.en && i.es));
    assert.ok(
      !/\bscore of\b|\bgrade\b|\bpoints\b/i.test(JSON.stringify(strong.items)),
      "no rubric points",
    );
  }
});

test("the support wording is never a diagnosis, a score, or a prediction", () => {
  const g = responseGuidance(skills.get("g6.percents"), 3);
  assert.match(g.note.en, /not a score/);
  assert.match(g.note.en, /never label a student/);
  assert.match(g.note.es, /no son una puntuación/i);
});

test("strategies and steps are bilingual data", () => {
  assert.deepEqual(
    STEPS.map((s) => s.id),
    ["read1", "read2", "read3", "plan", "solve", "check", "write"],
  );
  for (const id of ["read1", "read2", "read3", "cross", "own", "draw", "estimate", "check"])
    assert.ok(
      STRATEGIES.find((s) => s.id === id),
      id,
    );
  for (const s of STRATEGIES)
    assert.ok(
      s.title.es && s.text.es && s.ask.es && s.frames.length && s.frames.every((f) => f.es),
    );
  assert.ok(STEPS.every((s) => s.title.es && s.sub.es));
});

test("marking: sentence tools mark a sentence, the comparison counts and never names the answer", () => {
  const p = getWordProblems("g3.muldiv", 4, 1)[0];
  const toks = tokenize(p.text);
  assert.ok(toks.length > 6);
  let marks = {};
  const lastWord = toks.length - 1;
  marks = applyTool(marks, "question", lastWord, toks);
  const qWords = Object.keys(marks).length;
  assert.ok(qWords > 2);
  assert.deepEqual(
    applyTool(marks, "question", lastWord, toks),
    {},
    "tapping again removes the mark",
  );
  const res = compareMarks(p.text, p.spans, marks);
  const q = res.find((r) => r.tool === "question");
  assert.equal(q.ok, true);
  const none = compareMarks(p.text, p.spans, {});
  assert.ok(none.length >= 2 && none.every((r) => !r.ok));
  assert.ok(none.every((r) => !new RegExp(`\\b${p.answer.show.en}\\b`).test(r.message.en)));
});
