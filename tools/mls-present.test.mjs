import assert from "node:assert/strict";
import test from "node:test";
import { fluencyHref } from "../access-practice-lab/src/mls/fluency-launch.js";
import {
  fluencyForGrade,
  studioSkillsForFluency,
} from "../access-practice-lab/src/mls/fluency-map.js";
import {
  practiceProblem,
  sourceSkill,
  validateAnswer,
} from "../access-practice-lab/src/mls/fluency-problems.js";
import {
  buildDeck,
  itemSeed,
  PRESENT_ROOT,
  presentHref,
  presentLaunch,
  presentReturn,
  studentHref,
  studentSeed,
} from "../access-practice-lab/src/mls/present.js";

const everySkill = () =>
  Array.from({ length: 9 }, (_, grade) =>
    fluencyForGrade(grade).map((skill) => [grade, skill]),
  ).flat();

test("a deck is deterministic for a seed and different for the next seed", () => {
  const config = presentLaunch(6, "ratios", { studio: "g6.ratios", seed: 41, n: 8 });
  const a = buildDeck(config);
  assert.equal(a.length, 8);
  assert.deepEqual(buildDeck(config), a);
  assert.deepEqual(buildDeck({ ...config }), a);
  const next = buildDeck({ ...config, seed: 42 });
  assert.equal(next.length, 8);
  const shared = next.filter((item) => a.some((other) => other.question === item.question));
  assert.ok(shared.length <= 2, "New numbers (seed + 1) must not reuse the previous problems");
  assert.equal(new Set(a.map((item) => item.question)).size, a.length, "no repeated question");
});

test("every skill, level and seed gives a deck whose displayed answers the checker accepts", () => {
  let items = 0;
  let short = 0;
  for (const [grade, skill] of everySkill()) {
    for (const level of [1, 2, 3]) {
      const config = presentLaunch(grade, skill.id, { level, seed: 7, n: 12 });
      const deck = buildDeck(config);
      assert.ok(deck.length >= 1, `${grade}:${skill.id} L${level} has problems`);
      if (deck.length < 12) short++;
      const source = sourceSkill(grade, skill.id);
      for (const item of deck) {
        items++;
        assert.ok(item.question && item.answer !== "", `${grade}:${skill.id} has text`);
        // Re-derive the generated item and ask the real checker about the key the board will show.
        const original = [...Array(config.n * 10).keys()]
          .map((slot) => practiceProblem(source, itemSeed(7, slot), level))
          .find((candidate) => candidate.question === item.question);
        assert.ok(original, `${grade}:${skill.id} item comes from the generator`);
        assert.ok(
          validateAnswer(item.answer, original),
          `${grade}:${skill.id} "${item.answer}" for ${item.question}`,
        );
        if (item.choices) {
          assert.ok(
            validateAnswer(item.choices[item.answerIndex], original),
            `${grade}:${skill.id} choice key`,
          );
        }
        assert.ok(
          item.words.length > 0 && item.words.every((word) => word.en && word.es),
          "math words in both languages",
        );
        assert.ok(item.frame.en && item.frame.es, "partner frame in both languages");
        assert.doesNotMatch(item.frame.en + item.frame.es, /\d/, "a frame never states a number");
      }
    }
  }
  assert.ok(items > 3000);
  assert.ok(short < 40, `only a few small problem spaces fill fewer than 12 slots (${short})`);
});

test("Spanish is present when the skill has Spanish, and a missing translation is flagged", () => {
  let spanish = 0;
  for (const [grade, skill] of everySkill()) {
    const deck = buildDeck(presentLaunch(grade, skill.id, { n: 12 }));
    if (skill.capabilities.spanish) {
      spanish++;
      assert.ok(
        deck.some((item) => item.questionEs),
        `${grade}:${skill.id} has Spanish wording`,
      );
    }
    for (const item of deck) {
      if (item.questionEs) assert.equal(item.spanishMissing, false);
      if (item.spanishMissing) assert.equal(item.questionEs, "");
      if (item.choicesEs) assert.equal(item.choicesEs.length, item.choices.length);
    }
  }
  assert.ok(spanish > 50);
});

test("the launch sanitizer is an allowlist", () => {
  assert.equal(presentLaunch(9, "ratios"), null);
  assert.equal(presentLaunch("06", "ratios"), null);
  assert.equal(presentLaunch(2, "ratios"), null);
  assert.equal(presentLaunch(6, "no-such-skill"), null);
  assert.equal(presentLaunch(6, "ratios", { seed: 0 }).seed, 1);
  assert.equal(presentLaunch(6, "ratios", { seed: 4294967296 }).seed, 1);
  assert.equal(presentLaunch(6, "ratios", { seed: 4294967295 }).seed, 4294967295);
  assert.equal(presentLaunch(6, "ratios").n, 6);
  for (const n of [99, 3, 0, -4, "x", "1e1", "07x", 13])
    assert.equal(presentLaunch(6, "ratios", { n }).n, 6, `n=${n}`);
  for (const n of [4, 12, "9"]) assert.equal(presentLaunch(6, "ratios", { n }).n, Number(n));
  assert.equal(presentLaunch(6, "ratios", { level: 9 }).level, 2);
  assert.equal(presentLaunch(6, "ratios", { lang: "fr" }).lang, "en");
  assert.equal(presentLaunch(6, "ratios", { studio: "g8.functions" }).studio, "");
  const hostile = {
    studio: "g6.ratios",
    return: "https://evil.example",
    from: "family",
    learnerId: "private",
    answer: "private",
    n: 99,
    seed: 0,
  };
  const config = presentLaunch(6, "ratios", hostile);
  assert.deepEqual(
    Object.keys(config).sort(),
    ["grade", "level", "lang", "n", "seed", "sourceId", "studio", "support", "title"].sort(),
  );
  const href = presentHref(6, "ratios", hostile);
  assert.doesNotMatch(href, /evil|private|from=|learner|answer|return/);
  assert.match(
    presentReturn(config),
    /^\/access-practice-lab\/math-literacy\/skill\/g6-ratios\?.*focus=ratios(&|$)/,
  );
  assert.doesNotMatch(presentReturn({ ...config, studio: "" }), /focus=/);
  assert.match(presentReturn({ ...config, studio: "" }), /\/teach\?/);
  assert.equal(presentHref(9, "ratios"), "");
  assert.deepEqual(buildDeck(null), []);
  assert.deepEqual(buildDeck({ grade: 9, sourceId: "ratios" }), []);
});

test("an address round-trips and the students' link is a different valid set", () => {
  for (const [grade, skill] of everySkill()) {
    const studio = studioSkillsForFluency(grade, skill.id)[0];
    const config = presentLaunch(grade, skill.id, {
      studio,
      level: 3,
      lang: "bi",
      seed: 4294967295,
      n: 12,
      support: "more",
    });
    const href = presentHref(grade, skill.id, config);
    assert.ok(href.startsWith(`${PRESENT_ROOT}/${grade}/${skill.id}?`), href);
    const url = new URL(href, "https://example.test");
    assert.deepEqual(
      presentLaunch(grade, skill.id, Object.fromEntries(url.searchParams)),
      config,
      `${grade}:${skill.id}`,
    );
    const students = studentHref(config);
    assert.ok(
      students.includes(`/fluency/${grade}/${skill.id}?`) && students.includes("stage=practice"),
      students,
    );
    assert.equal(
      students.includes(`seed=${config.seed}&`) || students.endsWith(`seed=${config.seed}`),
      false,
      "students get other numbers",
    );
    assert.equal(
      new URL(students, "https://example.test").searchParams.get("seed"),
      String(studentSeed(config.seed)),
    );
  }
  assert.equal(
    studentHref(presentLaunch(6, "ratios", { seed: 5 })),
    fluencyHref(6, "ratios", {
      studio: "",
      level: 2,
      lang: "en",
      support: "standard",
      seed: studentSeed(5),
      stage: "practice",
    }),
  );
});

test("the skill page's board link equals presentHref for every skill and option set", async () => {
  const { boardHref } = await import("../access-practice-lab/src/views/math-literacy-today.js");
  const { fluencyForGrade, studioSkillsForFluency } = await import(
    "../access-practice-lab/src/mls/fluency-map.js"
  );
  let checked = 0;
  for (let grade = 0; grade <= 8; grade++) {
    for (const skill of fluencyForGrade(grade)) {
      const studio = studioSkillsForFluency(grade, skill.id)[0];
      for (const opts of [{}, { studio, level: 3, lang: "es", seed: 77, support: "more" }]) {
        assert.equal(
          boardHref(grade, skill.id, opts),
          presentHref(grade, skill.id, opts),
          `${grade}:${skill.id}`,
        );
        checked++;
      }
    }
  }
  assert.ok(checked > 200);
});
