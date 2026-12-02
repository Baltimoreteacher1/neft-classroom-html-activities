/**
 * Level engine, utterance banks and language registry (access-practice-lab/src/level/).
 * The engine is a classroom aid for checking and adapting text: these tests pin its rules with fixtures at every
 * level, pin the math-aware mode and the never-alter-numbers rule of simplify(), and prove the authored utterance
 * bank is complete, fits its own level, stays kind, and stays unreviewed until a human says otherwise.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { effectiveState, validateBlock } from "../shared/content-schema/v2.mjs";
import { build } from "./generate-level-data.mjs";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const readJson = (rel) => JSON.parse(readFileSync(join(LAB, rel), "utf8"));
const engine = await import(join(LAB, "src/level/index.js"));
const { analyzeText, levelFit, simplify, LEVEL_BOUNDS, protectedSpans } = engine;
const utt = await import(join(LAB, "src/level/utterances.js"));
const lang = await import(join(LAB, "src/level/languages.js"));
const RULES = readJson("content/level-rules.json");

const codes = (r) => r.reasons.map((x) => x.code);

/* Fixtures: fit = no harder than the level; fail = harder, with the reason codes that must appear. */
const FIXTURES = {
  1: {
    fit: ["I see a cat. The cat is big.", "We read. We talk. We write."],
    fail: [
      [
        "The children walked to the market because they needed to buy fresh vegetables for dinner.",
        ["long-sentence", "clauses-per-sentence"],
      ],
      ["Photosynthesis happens inside the chloroplasts.", ["tier3-words", "long-words"]],
      ["The door was closed by the wind.", ["passive-voice"]],
      ["Let's figure out the answer.", ["idiom"]],
    ],
  },
  2: {
    fit: ["We read a story. Then we talk about it.", "I like the park, but it is cold today."],
    fail: [
      [
        "Although the experiment failed, the students continued to work, and they wrote their observations.",
        ["long-sentence", "marker-too-advanced"],
      ],
      [
        "Please take out your notebook and write the date at the top of the page before the bell rings.",
        ["long-sentence"],
      ],
      ["The settlement developed because the river provided fresh water.", ["tier3-words"]],
    ],
  },
  3: {
    fit: [
      "When you finish the page, put your pencil down and look at the board.",
      "First, read the story. Then answer the questions, and check your work.",
    ],
    fail: [
      [
        "The scientists observed that the temperature increased, so they recorded the data, and they compared the results with the earlier measurements.",
        ["long-sentence", "long-words"],
      ],
      ["However, the explanation was widely accepted.", ["marker-too-advanced", "passive-voice"]],
      ["The government established numerous policies to regulate pollution.", ["tier3-words"]],
    ],
  },
  4: {
    fit: [
      "The class read the article and then discussed how the author supports the main idea, using examples from the text.",
      "Since the weather was cold, we stayed inside and finished our project.",
    ],
    fail: [
      [
        "Notwithstanding the considerable controversy surrounding the proposal, the committee, which had deliberated for several months, ultimately approved the amendment that regulated industrial emissions.",
        ["long-sentence", "marker-too-advanced"],
      ],
      [
        "Therefore, the hypothesis was supported although the sample was small.",
        ["marker-too-advanced"],
      ],
      ["It is not only a river but also a border.", ["complex-negation"]],
    ],
  },
  5: {
    fit: [
      "Although the weather was cold, the students walked to the museum, where they studied how people lived long ago.",
      "Whether the plan works depends on how carefully we follow the steps.",
    ],
    fail: [
      [
        "Notwithstanding the considerable controversy surrounding the proposal, the committee, which had deliberated for several months before the vote that finally regulated industrial emissions across the entire region, ultimately approved the amendment while several members who opposed it left the room.",
        ["long-sentence", "clauses-per-sentence"],
      ],
    ],
  },
  6: {
    fit: [
      "Although the committee disagreed at first, it approved the amendment, since its members agreed that cleaner air would benefit the whole region over time.",
    ],
    fail: [
      [
        "The committee, which had deliberated for several months before the vote that finally regulated industrial emissions across the entire region, ultimately approved the amendment that its opponents, who feared that the consequences would be costly for local manufacturers and workers, had tried to block, although several members who supported it left before the final count.",
        ["long-sentence", "clauses-per-sentence"],
      ],
    ],
  },
};

test("rules: authored data is versioned, six levels, bounds never get tighter as the level rises", () => {
  assert.match(RULES.version, /^\d{4}\.\d{2}\.\d{2}$/);
  assert.match(RULES.notice.en, /not an assessment/i);
  assert.match(RULES.notice.en, /official WIDA/i);
  assert.deepEqual(Object.keys(RULES.levels), ["1", "2", "3", "4", "5", "6"]);
  assert.deepEqual(Object.keys(LEVEL_BOUNDS).map(Number), [1, 2, 3, 4, 5, 6]);
  for (const key of [
    "avgSentenceWords",
    "maxSentenceWords",
    "maxClausesPerSentence",
    "clauseRate",
    "tier2Rate",
    "tier3Rate",
    "longWordRate",
    "maxPassives",
    "maxMarkerLevel",
  ])
    for (let n = 2; n <= 6; n++)
      assert.ok(
        LEVEL_BOUNDS[n][key] >= LEVEL_BOUNDS[n - 1][key],
        `${key} must not fall from level ${n - 1} to ${n}`,
      );
  for (const code of Object.keys(RULES.reasons)) {
    assert.ok(
      RULES.reasons[code].en && RULES.reasons[code].es,
      `reason ${code} needs English and Spanish`,
    );
  }
  assert.ok(Object.isFrozen(LEVEL_BOUNDS));
});

for (const [level, group] of Object.entries(FIXTURES)) {
  test(`levelFit level ${level}: texts that fit`, () => {
    for (const text of group.fit) {
      const r = levelFit(text, Number(level));
      assert.equal(
        r.ok,
        true,
        `${text} -> ${JSON.stringify(r.reasons.map((x) => [x.code, x.evidence]))}`,
      );
      assert.ok(r.estimatedLevel <= Number(level), `estimate ${r.estimatedLevel} for: ${text}`);
      assert.equal(r.reasons.length, 0);
    }
  });
  test(`levelFit level ${level}: texts that fail, with their reasons`, () => {
    for (const [text, expected] of group.fail) {
      const r = levelFit(text, Number(level));
      assert.equal(r.ok, false, text);
      for (const code of expected)
        assert.ok(codes(r).includes(code), `${code} missing for "${text}": got ${codes(r)}`);
      for (const reason of r.reasons) {
        assert.ok(reason.message.length > 10 && reason.messageEs.length > 10);
        assert.notEqual(reason.message, reason.messageEs);
        assert.ok("evidence" in reason);
        assert.equal(reason.level, Number(level));
      }
      if (Number(level) < 6) assert.ok(r.estimatedLevel > Number(level), `estimate for: ${text}`);
    }
  });
}

test("levelFit: estimatedLevel is the lowest level whose rules the text meets", () => {
  assert.equal(levelFit("I see a cat.", 6).estimatedLevel, 1);
  for (let n = 1; n <= 6; n++)
    for (const text of FIXTURES[n].fit) {
      const r = levelFit(text, n);
      assert.equal(levelFit(text, r.estimatedLevel).ok, true);
      if (r.estimatedLevel > 1) assert.equal(levelFit(text, r.estimatedLevel - 1).ok, false);
    }
  assert.equal(levelFit(FIXTURES[6].fail[0][0], 6).aboveTop, true);
});

test("levelFit: a text easier than the target is ok; Spanish messages on request", () => {
  assert.equal(levelFit("The cat sat.", 5).ok, true);
  const es = levelFit(FIXTURES[1].fail[1][0], 1, { lang: "es" });
  assert.match(es.reasons[0].message, /palabras/i);
  assert.match(es.reasons[0].messageEs, /palabras/i);
});

test("levelFit: invalid input fails fast, empty text returns a reason", () => {
  for (const bad of [0, 7, 1.5, "3", null, undefined, NaN])
    assert.throws(() => levelFit("Hi.", bad), RangeError);
  for (const empty of ["", "   ", null, undefined]) {
    const r = levelFit(empty, 3);
    assert.equal(r.ok, false);
    assert.equal(r.reasons[0].code, "empty");
  }
});

test("analyzeText: contract shape and English-only guard", () => {
  const m = analyzeText("The ratio is 3 to 2. We compare the two numbers because they matter.");
  for (const k of [
    "sentences",
    "words",
    "avgSentenceWords",
    "maxSentenceWords",
    "tier2Rate",
    "tier3Rate",
    "clauseRate",
    "markers",
    "flesch",
  ])
    assert.ok(k in m, k);
  assert.equal(m.sentences, 2);
  assert.ok(Array.isArray(m.markers) && m.markers.some((x) => x.word === "because"));
  assert.throws(() => analyzeText("Hola", { lang: "es" }), RangeError);
  assert.equal(analyzeText("").words, 0);
  assert.equal(analyzeText("x".repeat(7000)).truncated, true);
});

test("math-aware: numerals, operators and units are not hard words; math terms count apart", () => {
  const text = "Solve the equation 3x + 4 = 19. Then write the ratio 3/4 in 12 cm.";
  const plain = analyzeText(text);
  const math = analyzeText(text, { math: true });
  assert.ok(plain.tier3Count > math.tier3Count, "math terms leave the tier 3 count in math mode");
  assert.ok(math.mathTerms.includes("equation") && math.mathTerms.includes("ratio"));
  assert.ok(math.mathTermCount >= 2);
  assert.deepEqual(plain.numerals, ["3", "4", "19", "3/4", "12"]);
  for (const hard of [...math.tier2Words, ...math.tier3Words, ...math.longWords])
    assert.ok(!/\d/.test(hard));
  assert.equal(levelFit("Add 4 + 3 = 7 cm.", 1, { math: true }).ok, true);
  // The same lesson sentence is flagged for general academic vocabulary, not for being about math.
  const flagged = levelFit("Solve the equation.", 2);
  const aware = levelFit("Solve the equation.", 2, { math: true });
  assert.ok(codes(flagged).includes("tier3-words"));
  assert.ok(!codes(aware).includes("tier3-words"));
  // A text that is mostly math terms is still reported.
  const heavy = levelFit("ratio ratio ratio ratio. equation equation. fraction fraction.", 3, {
    math: true,
  });
  assert.ok(codes(heavy).includes("math-terms"));
});

test("protectedSpans: numbers, expressions, units and terms", () => {
  const spans = protectedSpans("Divide 1,200 m by 4 to get 3x - 2 = 10, the unit rate.").map(
    (s) => s.text,
  );
  for (const want of ["1,200", "m", "4", "3x - 2 = 10", "unit rate"])
    assert.ok(spans.includes(want), `${want} in ${spans}`);
  assert.deepEqual(protectedSpans("The cat sat on a mat."), []);
});

/* simplify */
const SIMPLIFY_SAMPLES = [
  "In order to solve the equation 3x + 4 = 19, we must subtract 4 from both sides, and then divide by 3; therefore x = 5. However, approximately 12 cm remain.",
  "The ratio of boys to girls is 3:2, and the unit rate is 1.5 per student, but the mean of the data is 4.25.",
  "Subsequent to the test, 25% of the class obtained a score of at least 80, so the median increased by 2.5 points.",
  "Compare 3/4 and 5/8 using the least common multiple, then write the sum as a mixed number, and check that 2 + 2 = 4.",
  "Prior to dinner, we purchased 12 apples for $3.50, and we utilize them in a pie; consequently, 4 remain.",
  "Plot the point (3, -2) in quadrant IV, then reflect it across the x-axis to get (3, 2), which has an absolute value of 2.",
];
const numbersOf = (s) => [...s.matchAll(/\d(?:[\d,]*\d)?(?:\.\d+)?/g)].map((m) => m[0]);
const opsOf = (s) => [...s.matchAll(/[+−×÷=<>≤≥^%]/g)].map((m) => m[0]);

test("simplify: authored rules only, meaning kept, never alters numbers, operators or math terms", () => {
  const ruleIds = new Set([
    ...RULES.simplify.phrases.map((r) => r.id),
    ...RULES.simplify.splits.map((r) => r.id),
  ]);
  for (const text of SIMPLIFY_SAMPLES)
    for (let level = 1; level <= 6; level++) {
      const r = simplify(text, level, { math: true });
      assert.equal(r.blocked, false);
      assert.deepEqual(numbersOf(r.text), numbersOf(text), `numbers at level ${level}: ${r.text}`);
      assert.deepEqual(opsOf(r.text), opsOf(text), `operators at level ${level}`);
      assert.deepEqual(
        protectedSpans(r.text)
          .map((s) => s.text.toLowerCase())
          .sort(),
        protectedSpans(text)
          .map((s) => s.text.toLowerCase())
          .sort(),
        `protected spans at level ${level}: ${r.text}`,
      );
      for (const c of r.changes) assert.ok(ruleIds.has(c.rule), `unknown rule ${c.rule}`);
      assert.equal(simplify(r.text, level, { math: true }).text, r.text, "idempotent");
      assert.equal(simplify(text, level, { math: true }).text, r.text, "deterministic");
    }
});

test("simplify: replaces words and splits long sentences, and reports what it did", () => {
  const r = simplify(
    "Prior to dinner, we purchased food, and we utilize it in a pie; consequently, little remains.",
    2,
  );
  assert.match(r.text, /^Before dinner/);
  assert.ok(r.changes.some((c) => c.rule === "prior-to"));
  assert.ok(r.changes.some((c) => c.rule === "utilize") || !/utilize/.test(r.text));
  assert.ok(!/purchase/i.test(r.text));
  const split = simplify(
    "We read the first chapter of the long story together, and we wrote a short summary of it for class.",
    2,
  );
  assert.ok(split.changes.some((c) => c.kind === "split"));
  assert.match(split.text, /\. We wrote/);
  assert.equal(simplify("The cat sat.", 3).changes.length, 0);
  assert.equal(simplify("However, it rained.", 2).text, "But it rained.");
});

test("simplify: a list is not split, a question is not split, a higher level keeps more of the text", () => {
  const list =
    "We bought red apples, green pears, and yellow bananas for the whole class today at the market.";
  assert.equal(simplify(list, 2).text, list);
  const q =
    "Can you read the first paragraph aloud, and can you tell me what it says about the river?";
  assert.equal(simplify(q, 2).text, q);
  const text = "Subsequent to the vote, the team obtained numerous supplies.";
  assert.ok(simplify(text, 1).changes.length >= simplify(text, 6).changes.length);
  assert.throws(() => simplify("Hi.", 9), RangeError);
});

test("simplify: result carries levelFit so the caller sees what is still above the target", () => {
  const r = simplify("The photosynthesis process requires sunlight.", 1);
  assert.equal(r.fit.ok, false);
  assert.ok(codes(r.fit).includes("tier3-words") || codes(r.fit).includes("long-words"));
});

/* utterance banks */
const en = readJson("content/utterances/en.json");
const es = readJson("content/utterances/es.json");
const FNS = ["greet", "ask", "clarify", "encourage", "hint", "correct_gently", "move_on"];
const sample = (t) => t.replace(/\{(\w+)\}/g, (_, k) => en.content.slotSamples[k]);

test("utterance banks: content-schema v2 blocks, hash-stamped, never reviewed by a model", async () => {
  assert.deepEqual(await validateBlock(en), []);
  assert.deepEqual(await validateBlock(es), []);
  assert.equal(effectiveState(en, "language_qa"), "draft");
  assert.equal(effectiveState(es, null, "es"), "draft");
  assert.equal(JSON.stringify([en.review, es.review]).includes('"reviewed"'), false);
  for (const b of es.content.bridges) {
    assert.equal(b.reviewStatus, "draft-unreviewed");
    assert.equal(b.machineAssisted, true);
  }
});

test("utterance banks: every level x function cell has 4+ English variants, one needing no slot, and a Spanish bridge", () => {
  assert.deepEqual(en.content.functions, FNS);
  let cells = 0;
  const ids = new Set();
  for (const fn of FNS)
    for (let level = 1; level <= 6; level++) {
      const cell = en.content.utterances.filter((u) => u.fn === fn && u.level === level);
      assert.ok(cell.length >= 4, `${fn} L${level}: ${cell.length} variants`);
      assert.ok(
        cell.some((u) => u.slots.length === 0),
        `${fn} L${level} needs a slot-free variant`,
      );
      assert.equal(new Set(cell.map((u) => u.text)).size, cell.length, "no duplicate text");
      cells++;
    }
  assert.equal(cells, 42);
  for (const u of en.content.utterances) {
    assert.ok(!ids.has(u.id), `duplicate id ${u.id}`);
    ids.add(u.id);
    const bridge = es.content.bridges.find((b) => b.id === u.id);
    assert.ok(bridge, `no Spanish bridge for ${u.id}`);
    assert.deepEqual(
      [...(bridge.text.match(/\{\w+\}/g) || [])].sort(),
      [...(u.text.match(/\{\w+\}/g) || [])].sort(),
      `slots differ in ${u.id}`,
    );
    assert.deepEqual(u.slots, [...new Set([...u.text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))]);
  }
  assert.equal(es.content.bridges.length, en.content.utterances.length);
});

test("utterance banks: every utterance passes levelFit for its own level", () => {
  for (const u of en.content.utterances) {
    const r = levelFit(sample(u.text), u.level);
    assert.equal(
      r.ok,
      true,
      `${u.id} "${sample(u.text)}": ${JSON.stringify(r.reasons.map((x) => [x.code, x.evidence]))}`,
    );
  }
});

test("utterance banks: kind tone, no scores, no levels, no shaming", () => {
  const banned =
    /\b(wrong|incorrect|bad|stupid|fail(?:ed|ure)?|score|grade|level|test|points?|mistake|dumb|lazy|should have)\b/i;
  for (const u of en.content.utterances) assert.ok(!banned.test(u.text), `${u.id}: ${u.text}`);
  for (const b of es.content.bridges)
    assert.ok(
      !/\b(incorrecto|mal|tonto|puntuaci[oó]n|nivel|calificaci[oó]n)\b/i.test(b.text),
      b.id,
    );
});

test("pickUtterance: deterministic given rng, covers the contract shape", () => {
  const a = utt.pickUtterance({
    fn: "hint",
    level: 3,
    slots: { word: "ratio" },
    lang: "es",
    rng: utt.seededRng(11),
  });
  const b = utt.pickUtterance({
    fn: "hint",
    level: 3,
    slots: { word: "ratio" },
    lang: "es",
    rng: utt.seededRng(11),
  });
  assert.deepEqual(a, b);
  assert.match(a.id, /^utt\.hint\.L3\.\d\d$/);
  assert.ok(a.text && a.bridge && a.reviewStatus === "draft-unreviewed");
  const seen = new Set();
  for (let i = 0; i < 40; i++)
    seen.add(
      utt.pickUtterance({
        fn: "greet",
        level: 2,
        slots: { topic: "fractions" },
        rng: utt.seededRng(i),
      }).id,
    );
  assert.ok(seen.size >= 3, "variants are reachable");
  assert.equal(utt.pickUtterance({ fn: "greet", level: 1, rng: () => 0 }).bridge, undefined);
  assert.equal(
    utt.pickUtterance({ fn: "greet", level: 1, lang: "ar", rng: () => 0 }).bridge,
    undefined,
  );
  assert.equal(utt.pickUtterance({ fn: "correct", level: 4, rng: () => 0 }).fn, "correct_gently");
  assert.ok(Array.isArray(utt.FUNCTIONS) && utt.FUNCTIONS.length === 7);
});

test("pickUtterance: every cell can be picked with no slots, and slot text is placed", () => {
  for (const fn of FNS)
    for (let level = 1; level <= 6; level++) {
      const r = utt.pickUtterance({ fn, level, rng: () => 0.5 });
      assert.ok(!/\{/.test(r.text), `${fn} ${level} left a slot open: ${r.text}`);
    }
  let hit = false;
  for (let i = 0; i < 30; i++) {
    const r = utt.pickUtterance({
      fn: "ask",
      level: 3,
      slots: { word: "median", topic: "data" },
      rng: utt.seededRng(i),
    });
    if (r.text.includes("median")) hit = true;
  }
  assert.ok(hit);
});

test("pickUtterance: unsafe slot text is refused and the picker falls back", () => {
  const bad = [
    "<script>alert(1)</script>",
    "x".repeat(41),
    "a b c d e",
    "{word}",
    "",
    "   ",
    "a/b",
    "${x}",
    "<b>hi</b>",
    "ratio;drop",
    null,
    undefined,
    {},
    [],
    "--",
    "ratio\u0000",
  ];
  for (const value of bad) {
    for (let i = 0; i < 12; i++) {
      const r = utt.pickUtterance({
        fn: "hint",
        level: 3,
        slots: { word: value },
        lang: "es",
        rng: utt.seededRng(i),
      });
      assert.equal(r.fellBack, true, JSON.stringify(value));
      assert.deepEqual(r.rejectedSlots, ["word"]);
      assert.ok(
        !/[<>{}\\/;\u0000]/.test(r.text + (r.bridge || "")),
        `unsafe text reached output: ${r.text}`,
      );
      assert.ok(!String(r.text).includes("script"));
    }
  }
  for (const value of [
    "ratio",
    "unit rate",
    "l'été",
    "3/4".replace("/", " "),
    "niño",
    "x-axis",
    "12",
  ])
    assert.equal(utt.safeSlot(value), value);
  assert.equal(utt.safeSlot("  two   words "), "two words");
  assert.throws(() => utt.pickUtterance({ fn: "nope", level: 1 }), TypeError);
  for (const level of [0, 7, 2.5, "3"])
    assert.throws(() => utt.pickUtterance({ fn: "greet", level }), RangeError);
  assert.throws(() => utt.pickUtterance({ fn: "greet", level: 1, rng: 5 }), TypeError);
});

test("pickUtterance: avoid skips recent ids while others exist", () => {
  const first = utt.pickUtterance({ fn: "encourage", level: 2, rng: () => 0 });
  const next = utt.pickUtterance({ fn: "encourage", level: 2, rng: () => 0, avoid: [first.id] });
  assert.notEqual(next.id, first.id);
  const all = utt.defaultBank.variants("encourage", 2).map((u) => u.id);
  assert.ok(
    all.includes(utt.pickUtterance({ fn: "encourage", level: 2, avoid: all, rng: () => 0 }).id),
  );
});

test("pickUtterance: a language whose bridge block was reviewed reports reviewed only through its status", () => {
  const blocks = [
    { lang: "en", status: "draft", content: en.content },
    { lang: "es", status: "reviewed", content: es.content },
  ];
  const bank = utt.createUtteranceBank(blocks);
  assert.equal(
    bank.pick({ fn: "greet", level: 1, lang: "es", rng: () => 0 }).reviewStatus,
    "reviewed",
  );
  assert.equal(
    utt.defaultBank.pick({ fn: "greet", level: 1, lang: "es", rng: () => 0 }).reviewStatus,
    "draft-unreviewed",
  );
  assert.throws(() => utt.createUtteranceBank([]), /English block/);
});

/* language registry */
const languagesJson = readJson("content/languages.json");

test("language registry: Spanish is the one language with features on, and nothing claims a review", () => {
  const live = lang.languagesWith("bridge").map((l) => l.code);
  assert.deepEqual(live, ["es"]);
  const es = lang.getLanguage("es");
  assert.equal(es.nativeName, "Español");
  assert.equal(es.reviewStatus, "draft-unreviewed");
  assert.deepEqual(Object.keys(es.features).sort(), ["bridge", "captions", "family", "ui"]);
  assert.ok(languagesJson.every((l) => ["none", "draft-unreviewed"].includes(l.reviewStatus)));
  assert.equal(lang.getLanguage("ar").dir, "rtl");
  assert.equal(lang.supports("ar", "ui"), false);
  assert.equal(lang.getLanguage("xx"), null);
  for (const l of lang.languagesWith("bridge"))
    assert.ok(
      utt.defaultBank.bridgeLangs().includes(l.code),
      `${l.code} has bridge on but no bridge bank`,
    );
  assert.throws(() => lang.languagesWith("telepathy"), RangeError);
});

test("language registry: adding a language is a data change, no code", () => {
  const added = {
    code: "pt",
    name: "Portuguese",
    nativeName: "Português",
    dir: "ltr",
    reviewStatus: "draft-unreviewed",
    features: { ui: true, family: false, captions: false, bridge: false },
  };
  const reg = lang.createLanguageRegistry([...languagesJson.filter((l) => l.code !== "pt"), added]);
  assert.deepEqual(
    reg.withFeature("ui").map((l) => l.code),
    ["es", "pt"],
  );
  assert.equal(reg.supports("pt", "ui"), true);
  assert.equal(lang.supports("pt", "ui"), false, "the shipped registry is unchanged");
  const fresh = {
    code: "so",
    name: "Somali",
    nativeName: "Soomaali",
    dir: "ltr",
    reviewStatus: "draft-unreviewed",
    features: { ui: false, family: false, captions: true, bridge: false },
  };
  assert.deepEqual(
    lang
      .createLanguageRegistry([...languagesJson, fresh])
      .withFeature("captions")
      .map((l) => l.code),
    ["es", "so"],
  );
});

test("language registry: invalid entries are rejected", () => {
  const ok = {
    code: "fr",
    name: "French",
    nativeName: "Français",
    dir: "ltr",
    reviewStatus: "draft-unreviewed",
    features: { ui: true, family: false, captions: false, bridge: false },
  };
  const cases = [
    { ...ok, reviewStatus: "reviewed" },
    { ...ok, code: "French" },
    { ...ok, dir: "up" },
    { ...ok, nativeName: "" },
    { ...ok, features: { ui: true } },
    { ...ok, features: { ...ok.features, extra: true } },
    { ...ok, reviewStatus: "none" },
    { ...ok, features: { ...ok.features, ui: "yes" } },
    null,
  ];
  for (const c of cases) assert.ok(lang.validateLanguage(c).length > 0, JSON.stringify(c));
  assert.deepEqual(lang.validateLanguage(ok), []);
  assert.throws(() => lang.createLanguageRegistry([ok, ok]), /duplicate/);
  assert.throws(() => lang.createLanguageRegistry("es"), TypeError);
});

test("generated modules are fresh: edit the JSON, then run node tools/generate-level-data.mjs", async () => {
  const files = await build();
  const same = (a, b) => {
    try {
      return JSON.stringify(JSON.parse(a)) === JSON.stringify(JSON.parse(b));
    } catch {
      return a === b;
    }
  };
  for (const [rel, text] of files)
    assert.ok(same(readFileSync(join(LAB, rel), "utf8"), text), `${rel} is stale`);
});
