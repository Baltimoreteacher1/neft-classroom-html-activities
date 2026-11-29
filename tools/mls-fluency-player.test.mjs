import assert from "node:assert/strict";
import test from "node:test";
import {
  parallelExample,
  praiseFor,
  questionIn,
  safeStrategy,
  trackLine,
} from "../access-practice-lab/src/mls/fluency-player.js";
import {
  practiceProblem,
  sourceSkill,
  validateAnswer,
} from "../access-practice-lab/src/mls/fluency-problems.js";
import {
  cleanProgress,
  cleanStreak,
  cleanTally,
  emptyProgress,
  emptyTally,
  harderOffer,
  progressFor,
  starsEarned,
  starsFor,
} from "../access-practice-lab/src/mls/fluency-progress.js";
import { ALL_SKILLS, generateProblem, seededRandom } from "../math/fluency-lab/problem-bank.js";

test("all active skills reuse seeded Fluency questions and answer checking at the standard level", () => {
  for (const source of ALL_SKILLS) {
    const skill = sourceSkill(source.grade, source.id);
    assert.equal(skill, source);
    for (let seed = 1; seed <= 36; seed += 1) {
      const expected = generateProblem(source, seededRandom(seed));
      const actual = practiceProblem(skill, seed, 2);
      assert.deepEqual(actual, expected, `${skill.grade}:${skill.id} seed ${seed}`);
      assert.ok(
        expected.answers.some((value) => validateAnswer(value, actual)),
        `${skill.id} seed ${seed}`,
      );
      assert.ok(!validateAnswer("", actual), skill.id);
      const warmup = practiceProblem(skill, seed, 1);
      assert.ok(
        warmup.answers.some((value) => validateAnswer(value, warmup)),
        `${skill.id} warm-up seed ${seed}`,
      );
    }
  }
  assert.equal(sourceSkill(1, "ratios"), null);
  assert.equal(sourceSkill(60, "add-10"), null);
});

test("a wrong try can open a genuinely different worked example", () => {
  const skill = sourceSkill(6, "ratios");
  const current = practiceProblem(skill, 3);
  const other = parallelExample(skill, current, 3, 2);
  assert.ok(other);
  assert.notEqual(other.question, current.question);
  assert.ok(other.answers.every((answer) => !validateAnswer(answer, current)));
  assert.equal(safeStrategy(current, `The answer is ${current.displayAnswer}.`), "");
  assert.equal(
    safeStrategy(current, "Use the same factor for both quantities."),
    "Use the same factor for both quantities.",
  );
  const repeated = { question: "8 + 0 = ?", answers: ["8"], displayAnswer: "8" };
  assert.equal(safeStrategy(repeated, "The result is 8."), "");
});

test("language choice translates a question without changing its math", () => {
  const skill = sourceSkill(6, "percent");
  const item = practiceProblem(skill, 65);
  assert.equal(questionIn(item, "en").text, item.question);
  assert.equal(questionIn(item, "es").lang, "es");
  const bilingual = questionIn(item, "bi");
  assert.equal(bilingual.original, item.question);
  assert.equal(bilingual.text, questionIn(item, "es").text);
});

test("versioned saves isolate learner slots, and evidence contains no typed math answers or journal entries", async () => {
  const base = { grade: 6, sourceId: "ratios", seed: 12, level: 2, count: 8 };
  const p1 = await progressFor(base, 1);
  const p2 = await progressFor(base, 2);
  const first = { ...emptyProgress(), index: 2, latestAnswer: "ignored" };
  const second = {
    ...first,
    index: 3,
    recent: [{ ok: true, supported: false, answer: "ignored" }],
  };
  await Promise.all([p1.save(first), p1.save(second), p1.saveExplanation("I scaled both terms.")]);
  const reloaded = await progressFor(base, 1);
  assert.deepEqual(reloaded.state, {
    ...emptyProgress(),
    index: 3,
    recent: [{ kind: "try", ok: true, supported: false }],
  });
  assert.equal(await reloaded.journal(), "I scaled both terms.");
  assert.deepEqual(p2.state, emptyProgress());
  assert.equal(await p2.journal(), "");
  assert.deepEqual(cleanProgress({ version: 99, index: 6 }, 8), emptyProgress());
});

test("stars come from first-try answers with no hint, and finishing always earns one", () => {
  assert.deepEqual(
    [8, 7, 6, 5, 4, 0].map((n) => starsEarned(n, 8)),
    [3, 3, 2, 2, 1, 1],
  );
  assert.deepEqual(
    [3, 2, 1, 0].map((n) => starsEarned(n, 3)),
    [3, 2, 1, 1],
  );
  assert.deepEqual(
    [12, 11, 10, 8, 7].map((n) => starsEarned(n, 12)),
    [3, 3, 2, 2, 1],
  );
  assert.equal(starsEarned(0, 0), 1);
});

test("praise names what the learner did and is the same for the same problem, in both languages", () => {
  const ratios = sourceSkill(6, "ratios");
  const equations = sourceSkill(8, "linear-equations");
  for (const skill of [ratios, equations, sourceSkill(0, "subitize")]) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const first = praiseFor(skill, seed, { tries: 1, helped: false }, "en");
      assert.equal(first, praiseFor(skill, seed, { tries: 1, helped: false }, "en"));
      assert.ok(/^You /.test(first), first);
      assert.ok(
        /^(Lo|Le|Con|Dividiste|Elegiste|Usaste|Notaste|Relacionaste|Mantuviste|Comparaste|Observaste|Encontraste|Deshiciste|Colocaste|Prestaste|Te|Contaste|Leíste)/.test(
          praiseFor(skill, seed, { tries: 1 }, "es"),
        ),
      );
    }
  }
  const lines = new Set(
    Array.from({ length: 12 }, (_, seed) => praiseFor(ratios, seed + 1, {}, "en")),
  );
  assert.equal(lines.size, 3, "a set cycles through varied lines");
  assert.ok(
    praiseFor(ratios, 1, {}, "en").length > 10 &&
      ![...lines].some((line) => /correct|score|grade/i.test(line)),
  );
  assert.notEqual(
    praiseFor(ratios, 4, { tries: 3 }, "en"),
    praiseFor(ratios, 4, { tries: 1 }, "en"),
  );
  assert.match(praiseFor(ratios, 4, { tries: 1, helped: true }, "en"), /hint|help/);
  assert.match(praiseFor(ratios, 4, { tries: 2 }, "en"), /again|kept going/);
  assert.equal(praiseFor(null, 5, {}, "en"), praiseFor({ strand: "Unknown" }, 5, {}, "en"));
});

test("the harder-one offer needs three first-try answers in a row and an existing challenge range", () => {
  const tally = { ...emptyTally(), clean: [0, 1, 2, 4, 5] };
  assert.equal(cleanStreak(tally, 2), 3);
  assert.equal(cleanStreak(tally, 3), 0);
  assert.equal(cleanStreak(tally, 5), 2);
  const base = { level: 2, count: 8, stretch: true };
  assert.equal(harderOffer(tally, 2, base), true);
  assert.equal(harderOffer(tally, 1, base), false, "only two in a row");
  assert.equal(harderOffer(tally, 5, base), false, "the run was broken at index 3");
  assert.equal(
    harderOffer(tally, 2, { ...base, stretch: false }),
    false,
    "no challenge range for this skill",
  );
  assert.equal(
    harderOffer(tally, 2, { ...base, level: 3 }),
    false,
    "already at the challenge level",
  );
  assert.equal(harderOffer({ ...tally, hard: [3] }, 2, base), false, "already accepted");
  assert.equal(
    harderOffer({ ...emptyTally(), clean: [5, 6, 7] }, 7, base),
    false,
    "no next problem",
  );
  assert.equal(
    harderOffer({ ...emptyTally(), clean: [0, 1, 2, 3, 4, 5] }, 5, base),
    true,
    "offered again after the next three",
  );
  assert.equal(harderOffer({ ...emptyTally(), clean: [0, 1, 2, 3] }, 3, base), false);
});

test("tallies and stars use their own keys, keep the best result and leave version 1 progress untouched", async () => {
  assert.equal(cleanTally({ version: 2, clean: [0] }, 8), null);
  assert.deepEqual(cleanTally({ version: 1, clean: [3, 1, 1, 99, -1, "x"], hard: [2.5, 4] }, 8), {
    version: 1,
    clean: [1, 3],
    hard: [4],
  });
  const base = { grade: 6, sourceId: "percent", seed: 77, level: 2, count: 8 };
  const slotOne = await progressFor(base, 1);
  assert.deepEqual(slotOne.tally, emptyTally(), "a fresh set starts a tally");
  await slotOne.saveTally({ ...emptyTally(), clean: [0, 1, 2], hard: [3] });
  await slotOne.save({ ...emptyProgress(), index: 3 });
  const reloaded = await progressFor(base, 1);
  assert.deepEqual(reloaded.tally, { version: 1, clean: [0, 1, 2], hard: [3] });
  assert.deepEqual(reloaded.state, { ...emptyProgress(), index: 3 });
  const legacy = await progressFor({ ...base, seed: 78 }, 1);
  await legacy.save({ ...emptyProgress(), index: 2 });
  assert.equal(
    (await progressFor({ ...base, seed: 78 }, 1)).tally,
    null,
    "a set begun before tallies has no tally-based stars",
  );

  assert.equal(await starsFor(6, "percent", 1), 0);
  assert.equal(await slotOne.saveStars(2), 2);
  assert.equal(await slotOne.saveStars(1), 2, "a lower result never replaces the best");
  assert.equal(await slotOne.saveStars(3), 3);
  assert.equal(await starsFor(6, "percent", 1), 3);
  assert.equal(await starsFor(6, "percent", 2), 0, "learner slots stay apart");
  assert.equal(await starsFor(6, "ratios", 1), 0, "skills stay apart");
  assert.equal(await slotOne.saveStars(9), 3, "an out-of-range value is ignored");
});

test("the race line says where both racers are in words", () => {
  assert.equal(trackLine(3, 2, "en"), "You are on space 3 of 6. The rival is on space 2.");
  assert.equal(trackLine(0, 0, "en"), "You are at the start. The rival is at the start.");
  assert.equal(trackLine(6, 4, "en"), "You are on the finish line. The rival is on space 4.");
  assert.equal(trackLine(3, 2, "es"), "Estás en el espacio 3 de 6. El rival está en el espacio 2.");
  assert.equal(trackLine(0, 6, "es"), "Estás en la salida. El rival está en la meta.");
});
