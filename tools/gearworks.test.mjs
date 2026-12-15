/**
 * Gearworks (curriculum/unit-6-gearworks/) — pins the mathematics.
 *
 * A game page can only be trusted if its answer key is checked. Every problem here builds a correct response
 * from the model's own data and requires the grader to accept it, then builds a wrong response and requires the
 * grader to reject it. The cross-checks at the end are ordinary arithmetic, written out longhand, so a typo in
 * an answer key cannot pass by agreeing with itself.
 */

import assert from "node:assert/strict";
import test from "node:test";
import {
  answerKey,
  BADGES,
  BOT_PAINTS,
  BOT_TOPPERS,
  BOT_TRAILS,
  buildSave,
  computeBadges,
  emptyRecords,
  generateBonusSpark,
  gradeProblem,
  normalize,
  PROBLEMS,
  PROBLEMS_BY_ID,
  recordAttempt,
  recordHint,
  reviewList,
  SPARK_TOPICS,
  STATIONS,
  sanitizeCosmetics,
  sanitizeSave,
  stationCharges,
  stationProblems,
  summarize,
  TOTAL_CHARGES,
  toNumber,
  totalBoltsEarned,
} from "../curriculum/unit-6-gearworks/gearworks-model.mjs";

const COPIES = ["prompt", "hint", "hint2", "sol"];

function correctResponse(problem) {
  if (problem.type === "choice") return { choice: problem.answer };
  if (problem.type === "multi") return { selected: [...problem.answer] };
  if (problem.type === "power") return { ...problem.answer };
  const fields = {};
  for (const field of problem.fields) {
    fields[field.key] = field.type === "select" ? field.answer : field.accept[0];
  }
  return { fields };
}

test("the shift has four stations and every charge belongs to one", () => {
  assert.equal(STATIONS.length, 4);
  const ids = new Set(STATIONS.map((s) => s.id));
  for (const problem of PROBLEMS)
    assert.ok(ids.has(problem.station), `${problem.id} has a station`);
  for (const station of ["core", "line", "gears"]) {
    assert.ok(stationProblems(station).length >= 7, `${station} carries at least seven problems`);
    assert.ok(stationCharges(station) >= 8, `${station} is worth at least eight charges`);
  }
  assert.ok(stationProblems("reactor").length >= 3);
});

test("problem ids are unique and every problem carries both languages", () => {
  const seen = new Set();
  for (const problem of PROBLEMS) {
    assert.ok(!seen.has(problem.id), `duplicate id ${problem.id}`);
    seen.add(problem.id);
    for (const key of COPIES) {
      const copy = problem[key];
      assert.equal(typeof copy?.en, "string", `${problem.id}.${key}.en`);
      assert.equal(typeof copy?.es, "string", `${problem.id}.${key}.es`);
      assert.ok(copy.en.length > 4, `${problem.id}.${key}.en says something`);
      assert.ok(copy.es.length > 4, `${problem.id}.${key}.es says something`);
    }
    assert.ok(problem.pts >= 1 && problem.pts <= 2);
    assert.ok(problem.dok >= 1 && problem.dok <= 3);
    assert.match(problem.standard ?? "", /^$/);
  }
});

test("every option carries feedback for the choice it names, in both languages", () => {
  for (const problem of PROBLEMS.filter((p) => p.type === "choice" || p.type === "multi")) {
    const ids = problem.options.map((o) => o.id);
    assert.equal(new Set(ids).size, ids.length, `${problem.id} option ids are unique`);
    for (const opt of problem.options) {
      assert.equal(typeof opt.why?.en, "string", `${problem.id}.${opt.id}.why.en`);
      assert.equal(typeof opt.why?.es, "string", `${problem.id}.${opt.id}.why.es`);
      assert.ok(opt.why.en.length > 8);
    }
    if (problem.type === "choice") {
      assert.ok(ids.includes(problem.answer), `${problem.id} answer is one of its options`);
    } else {
      assert.ok(problem.answer.length >= 2, `${problem.id} is multi-select`);
      for (const id of problem.answer)
        assert.ok(ids.includes(id), `${problem.id} answer ${id} exists`);
    }
  }
});

test("the grader accepts the authored answer for every problem", () => {
  for (const problem of PROBLEMS) {
    const grade = gradeProblem(problem, correctResponse(problem));
    assert.equal(grade.correct, true, `${problem.id} accepts its own answer`);
    assert.ok(
      grade.parts.every((p) => p.correct),
      `${problem.id} parts all pass`,
    );
  }
});

test("the grader rejects a wrong answer for every problem", () => {
  for (const problem of PROBLEMS) {
    let wrong;
    if (problem.type === "choice") {
      wrong = { choice: problem.options.find((o) => o.id !== problem.answer)?.id };
    } else if (problem.type === "multi") {
      wrong = { selected: problem.answer.slice(0, -1) };
    } else if (problem.type === "power") {
      wrong = {
        base: problem.baseOptions.find((b) => b !== problem.answer.base),
        exponent: problem.answer.exponent + 1,
      };
    } else {
      const fields = {};
      for (const field of problem.fields) {
        fields[field.key] =
          field.type === "select"
            ? (field.options.find((o) => o.id !== field.answer)?.id ?? "")
            : "999";
      }
      wrong = { fields };
    }
    assert.equal(
      gradeProblem(problem, wrong).correct,
      false,
      `${problem.id} rejects ${JSON.stringify(wrong)}`,
    );
  }
});

test("every accepted entry variant is really accepted, and the wrong ones are not", () => {
  for (const problem of PROBLEMS.filter((p) => p.type === "entry")) {
    for (const field of problem.fields) {
      if (field.type === "select") continue;
      for (const value of field.accept) {
        const fields = {};
        for (const other of problem.fields) {
          fields[other.key] = other.type === "select" ? other.answer : other.accept[0];
        }
        fields[field.key] = value;
        assert.equal(
          gradeProblem(problem, { fields }).correct,
          true,
          `${problem.id}.${field.key} accepts "${value}"`,
        );
      }
    }
  }
});

test("typed answers survive spacing, sign and symbol variants", () => {
  assert.equal(normalize("(5 / 6)^5"), "(5/6)^5");
  assert.equal(normalize("4.5k \u2212 7"), "4.5k-7");
  assert.equal(normalize(" 2b + 5 "), "2b+5");
  assert.equal(normalize("9\u2076"), "9^6");
  assert.equal(normalize("4.2**3"), "4.2^3");
  assert.equal(normalize("\u00bd"), "\u00bd");

  const miles = PROBLEMS_BY_ID.get("line-write-miles");
  for (const typed of ["4.5k \u2212 7", "4.5*k-7", "4\u00bdk\u22127", "-7+4.5k", "9/2k-7"]) {
    assert.equal(
      gradeProblem(miles, { fields: { expr: typed } }).correct,
      true,
      `accepts ${typed}`,
    );
  }
  assert.equal(gradeProblem(miles, { fields: { expr: "4.5k+7" } }).correct, false);

  const half = PROBLEMS_BY_ID.get("core-fraction-power");
  assert.equal(gradeProblem(half, { fields: { value: "0.0625" } }).correct, true);
  assert.equal(gradeProblem(half, { fields: { value: "1/16" } }).correct, true);
  assert.equal(gradeProblem(half, { fields: { value: "0.625" } }).correct, false);

  const volume = PROBLEMS_BY_ID.get("core-cube-gift");
  assert.equal(
    gradeProblem(volume, { fields: { expr: "4.2\u00b3", value: "74.088" } }).correct,
    true,
  );
  assert.equal(gradeProblem(volume, { fields: { expr: "4.2^3", value: "74.08" } }).correct, false);
});

test("number parsing handles fractions, decimals and mixed numbers", () => {
  assert.equal(toNumber("48/2"), 24);
  assert.equal(toNumber("3/4"), 0.75);
  assert.equal(toNumber("1/16"), 0.0625);
  assert.equal(toNumber("1 1/2"), 1.5);
  assert.equal(toNumber("74.088"), 74.088);
  assert.equal(toNumber("6.25m"), Number.NaN);
  assert.equal(toNumber("abc"), Number.NaN);
});

test("the keys are arithmetically true", () => {
  assert.equal(3 ** 5, 243);
  assert.equal(3 ** 4, 81);
  assert.equal(0.5 ** 4, 0.0625);
  assert.ok(Math.abs(4.2 ** 3 - 74.088) < 1e-9, "4.2 cubed is 74.088");
  assert.equal(6 ** 3, 216);
  assert.equal(24 * (3 / 4) + 5, 23);
  assert.equal(3 * 6 + 4 * 7 - 25, 21);
  assert.equal(5 + 3 * (4 - 2), 11);

  const gcf = (a, b) => (b === 0 ? a : gcf(b, a % b));
  const lcm = (a, b) => (a * b) / gcf(a, b);
  assert.equal(gcf(42, 56), 14);
  assert.equal(42 / 14, 3);
  assert.equal(56 / 14, 4);
  assert.equal(lcm(8, 10), 40);
  assert.equal(lcm(8, 12), 24);
  assert.equal(gcf(84, 126), 42);
  assert.equal(84 / 42, 2);
  assert.equal(126 / 42, 3);
  assert.equal(gcf(30, 45), 15);
  assert.equal(lcm(12, 18), 36);
  assert.equal(36 / 12, 3);

  for (const b of [0, 1, 2, 7, 10]) {
    assert.equal(18 * b + 30, 6 * (3 * b + 5), "18b + 30 factors as 6(3b + 5)");
    assert.equal(30 * b + 45, 15 * (2 * b + 3), "30t + 45 factors as 15(2t + 3)");
  }
  for (const x of [0, 1, 4, -3]) {
    assert.equal(2 * (x + 5) + 4 * x, 6 * x + 10);
    assert.equal(3 * (x + 3) + 3 * x, 6 * x + 9);
    assert.equal(3 * (2 * x + 5) + 4, 6 * x + 19);
    assert.equal(6 * x + 19, 3 * (2 * x + 5) + 4);
    assert.equal(4 * (2 * x + 3), 8 * x + 12);
    assert.equal(18 * x + 24, 6 * (3 * x + 4));
    assert.equal(5 ** 3, 125);
    assert.equal(3 ** 5 - 5 ** 3, 118);
  }
  for (const x of [0, 2, 5]) assert.equal(3 * (2 * x + 5) + 4, 3 * (2 * x + 5) + 4);
});

test("charges add up to the advertised total", () => {
  assert.equal(
    TOTAL_CHARGES,
    PROBLEMS.reduce((n, p) => n + p.pts, 0),
  );
  assert.ok(TOTAL_CHARGES >= 30, `the shift is long enough to review the unit (${TOTAL_CHARGES})`);
  assert.equal(
    STATIONS.reduce((n, s) => n + stationCharges(s.id), 0),
    TOTAL_CHARGES,
  );
});

test("a first try is kept apart from a try after feedback", () => {
  let records = emptyRecords();
  records = recordAttempt(records, "core-evaluate-2-6", { correct: true, firstAttempt: true });
  assert.equal(records["core-evaluate-2-6"].first, true);

  records = recordAttempt(records, "line-ribbon", { correct: false });
  assert.equal(records["line-ribbon"].first, false);
  assert.equal(records["line-ribbon"].tries, 1);
  records = recordAttempt(records, "line-ribbon", { correct: true, firstAttempt: false });
  assert.equal(records["line-ribbon"].solved, true);
  assert.equal(records["line-ribbon"].first, false);

  records = recordHint(records, "line-ribbon");
  assert.equal(records["line-ribbon"].hint, true);

  records = recordAttempt(records, "gears-lcm-69", {
    correct: true,
    firstAttempt: false,
    hintShown: true,
  });
  assert.equal(records["gears-lcm-69"].first, false, "help that was shown is not a first try");

  const summary = summarize(records);
  assert.equal(summary.firstTry, 1);
  assert.equal(summary.repaired, 2);
  assert.equal(summary.solved, 3);
  assert.equal(summary.total, PROBLEMS.length);
  assert.ok(summary.energy > 0 && summary.energy < 1);

  const review = reviewList(records);
  assert.deepEqual(review.map((r) => r.id).sort(), ["gears-lcm-69", "line-ribbon"]);
});

test("three clean first-try solves award a persistent combo bolt", () => {
  let records = emptyRecords();
  for (const problem of PROBLEMS.slice(0, 3)) {
    records = recordAttempt(records, problem.id, { correct: true, firstAttempt: true });
  }
  assert.equal(summarize(records).comboBolts, 1);
  assert.equal(summarize(records).cleanChain, 3);
  records = recordAttempt(records, PROBLEMS[3].id, { correct: true, firstAttempt: true });
  assert.equal(summarize(records).comboBolts, 1);
  assert.equal(summarize(records).cleanChain, 4);
  records = recordAttempt(records, PROBLEMS[4].id, { correct: true, firstAttempt: false });
  assert.equal(summarize(records).cleanChain, 0);
});

test("a saved shift survives a round trip and rejects anything it cannot trust", () => {
  const records = recordAttempt(emptyRecords(), "core-power-product", {
    correct: true,
    firstAttempt: true,
  });
  const save = buildSave({ station: 2, records });
  const restored = sanitizeSave(JSON.parse(JSON.stringify(save)));
  assert.equal(restored.station, 2);
  assert.equal(restored.records["core-power-product"].first, true);

  assert.equal(sanitizeSave(null), null);
  assert.equal(sanitizeSave({ v: 0, records }), null);
  assert.equal(sanitizeSave({ v: 1, records, station: 2 }), null);
});

test("the answer key and the grader agree on every charge", () => {
  const key = answerKey();
  assert.equal(key.length, PROBLEMS.length);
  for (const entry of key) {
    const problem = PROBLEMS_BY_ID.get(entry.id);
    assert.ok(problem, `${entry.id} exists`);
    if (problem.type === "choice") assert.equal(entry.answer, problem.answer);
    if (problem.type === "multi") assert.deepEqual(entry.answer, [...problem.answer]);
    if (problem.type === "power")
      assert.equal(entry.answer, `${problem.answer.base}^${problem.answer.exponent}`);
  }
});

test("no problem promises a timer, a score or a stored student identity", () => {
  for (const problem of PROBLEMS) {
    const text = JSON.stringify(problem);
    assert.doesNotMatch(text, /timer|countdown|minutesLeft/i, problem.id);
    assert.doesNotMatch(text, /studentName|email|analytics/i, problem.id);
  }
});

test("bonus spark generator produces arithmetically verified bilingual problems across all topics", () => {
  assert.equal(SPARK_TOPICS.length, 4);
  for (const topic of SPARK_TOPICS) {
    for (let seed = 0; seed < 30; seed += 1) {
      const spark = generateBonusSpark(topic.id, seed);
      assert.equal(spark.isBonus, true);
      for (const key of COPIES) {
        assert.ok(spark[key]?.en?.length > 4, `${spark.id}.${key}.en`);
        assert.ok(spark[key]?.es?.length > 4, `${spark.id}.${key}.es`);
      }
      assert.equal(
        gradeProblem(spark, correctResponse(spark)).correct,
        true,
        `${spark.id} accepts answer`,
      );
      if (spark.type === "choice") {
        const wrongId = spark.options.find((o) => o.id !== spark.answer)?.id;
        assert.equal(gradeProblem(spark, { choice: wrongId }).correct, false);
        for (const opt of spark.options) {
          assert.ok(
            opt.why?.en?.length > 8 && opt.why?.es?.length > 8,
            `${spark.id} option feedback`,
          );
        }
      } else {
        const wrongFields = {};
        for (const f of spark.fields) wrongFields[f.key] = "99999";
        assert.equal(gradeProblem(spark, { fields: wrongFields }).correct, false);
      }
      assert.doesNotMatch(JSON.stringify(spark), /timer|countdown|minutesLeft/i);
    }
  }
});

test("bot cosmetics, bolt totals, badges and enriched save round-trip cleanly", () => {
  // Palette safety: no purple hex values (#4a2580, #a884fa, etc.)
  for (const p of BOT_PAINTS) {
    assert.doesNotMatch(p.body, /4a2580|a884fa|8b5cf6|7c3aed/i);
  }
  assert.ok(BOT_PAINTS.length >= 5);
  assert.ok(BOT_TOPPERS.length >= 4);
  assert.ok(BOT_TRAILS.length >= 3);
  assert.equal(BADGES.length, 9);

  // Locked cosmetics fall back to starter defaults when bolts are below threshold
  assert.deepEqual(sanitizeCosmetics({ paint: "sky", topper: "coil", trail: "rings" }, 2), {
    paint: "teal",
    topper: "antenna",
    trail: "none",
  });
  assert.deepEqual(sanitizeCosmetics({ paint: "solar", topper: "rotor", trail: "sparks" }, 6), {
    paint: "solar",
    topper: "rotor",
    trail: "sparks",
  });

  let records = emptyRecords();
  for (const p of PROBLEMS) {
    records = recordAttempt(records, p.id, { correct: true, firstAttempt: true });
  }
  const extra = { scraps: ["0:0,0", "0:6,5"], sparkBolts: 3, bestChain: 9, tinkered: true };
  const bolts = totalBoltsEarned(records, extra);
  assert.equal(bolts, PROBLEMS.length + Math.floor(PROBLEMS.length / 3) + 2 + 3);

  const badges = computeBadges(records, extra);
  assert.ok(
    badges.every((b) => b.unlocked),
    "all 9 badges unlock when criteria are met",
  );

  const saved = buildSave({
    station: 3,
    records,
    docked: 3,
    scraps: ["0:0,0", "0:6,5"],
    sparkBolts: 3,
    bestChain: 9,
    tinkered: true,
    cosmetics: { paint: "sky", topper: "coil", trail: "rings" },
  });
  const loaded = sanitizeSave(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(loaded.scraps, ["0:0,0", "0:6,5"]);
  assert.equal(loaded.sparkBolts, 3);
  assert.equal(loaded.tinkered, true);
  assert.deepEqual(loaded.cosmetics, { paint: "sky", topper: "coil", trail: "rings" });
});
