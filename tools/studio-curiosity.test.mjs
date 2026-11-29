import assert from "node:assert/strict";
import { test } from "node:test";
import { outputs } from "../scripts/generate-practice-studios.mjs";
import {
  curiosityForLesson,
  curiosityManifest,
  validateCuriosityManifest,
} from "../scripts/lib/curiosity-content.mjs";
import "../assets/studio/curiosity.js";

const model = globalThis.StudioCuriosity;
const rates = curiosityForLesson("3-8");
const discounts = curiosityForLesson("4-4");
const tiles = curiosityForLesson("6-6");

test("pilot manifest validates canonical resources and relationship integrity", () => {
  assert.equal(validateCuriosityManifest(), curiosityManifest);
  assert.deepEqual(Object.keys(curiosityManifest.lessons).sort(), ["3-8", "4-4", "6-6"]);
  assert.equal(curiosityForLesson("2-1"), null);
  assert.equal(rates.review.to, "3-2");
  assert.equal(rates.related.to, "3-3");
  for (const [mutate, expected] of [
    [(data) => data.relationships.push(data.relationships[0]), /duplicate/],
    [
      (data) => {
        data.relationships[0].to = "22-1";
      },
      /unknown relationship/,
    ],
    [
      (data) => {
        data.relationships[0].url = "/practice-hub/";
      },
      /missing resource/,
    ],
    [
      (data) => {
        data.relationships.push({
          ...data.relationships[0],
          from: "3-2",
          to: "3-8",
          url: "/math/practice-studio/3-8/",
        });
      },
      /cycle/,
    ],
    [
      (data) => {
        delete data.lessons["3-8"].explain.es;
      },
      /both languages/,
    ],
    [
      (data) => {
        data.lessons["6-6"].recovery.operands = data.lessons["6-6"].transfer.operands;
      },
      /must differ/,
    ],
  ]) {
    const changed = structuredClone(curiosityManifest);
    mutate(changed);
    assert.throws(() => validateCuriosityManifest(changed), expected);
  }
});

test("a new configured lesson renders both variants through the generator", () => {
  const fixture = structuredClone(curiosityManifest);
  const newLesson = structuredClone(fixture.lessons["3-8"]);
  newLesson.id = "3-2";
  delete newLesson.entryChecks;
  delete newLesson.practiceWrongChoices;
  newLesson.practiceTags = {};
  newLesson.title = { en: "Synthetic pilot preview", es: "Vista previa de prueba" };
  fixture.lessons["3-2"] = newLesson;
  validateCuriosityManifest(fixture);
  const { files } = outputs({ only: ["3-2"], curiosityManifest: fixture });
  for (const suffix of ["", "challenge/"]) {
    const html = files.get(`math/practice-studio/3-2/${suffix}index.html`);
    assert.match(html, /id="studio-curiosity-data"/);
    assert.match(html, /Synthetic pilot preview/);
    assert.match(html, /\/assets\/studio\/curiosity\.js/);
  }
  const fallback = outputs({ only: ["3-2"] }).files.get("math/practice-studio/3-2/index.html");
  assert.doesNotMatch(fallback, /id="studio-curiosity-data"/);
});

test("unit-rate model compares equal quantities and transfer checks exact values and units", () => {
  const baseline = model.describe(rates, 6, "en");
  assert.equal(baseline.value, 1.5);
  assert.equal(baseline.better, "B");
  assert.deepEqual(baseline.rows[0], ["1 · unit rate", "$2", "$1.5"]);
  assert.equal(model.describe(rates, 3).better, "A");
  assert.equal(model.describe(rates, "").value, 1.5);
  assert.equal(model.describe(rates, 99).value, 1.5);
  for (const input of ["1.5", "$1.50", "3/2", "1 1/2", "12 ÷ 8"]) {
    assert.ok(
      model
        .evaluate(rates.model, rates.transfer, [input, "10/5", "0", "0"], "en")
        .every((row) => row.correct),
    );
  }
  assert.ok(
    model
      .evaluate(rates.model, rates.transfer, ["1,5", "2", "0", "0"], "es")
      .every((row) => row.correct),
  );
  for (const input of ["", "no", "3/0", "1.5+3", "1.50001", "1.5 items per dollar"]) {
    assert.equal(
      model.evaluate(rates.model, rates.transfer, [input, "2", "0", "0"], "en")[0].correct,
      false,
    );
  }
  assert.deepEqual(
    model
      .evaluate(rates.model, rates.transfer, ["8/12", "5/10", "1", "1"], "en")
      .map((row) => row.misconception),
    ["reverse-rate", "reverse-rate", "compare-totals", "reverse-rate"],
  );
});

test("percent compares savings separately from final prices", () => {
  const baseline = model.describe(discounts, 30);
  assert.equal(baseline.value, 6);
  assert.deepEqual(baseline.rows, [
    ["A · 20%", "$30", "$6", "$24"],
    ["B · 25%", "$20", "$5", "$15"],
  ]);
  assert.equal(model.describe(discounts, 40).value, 8);
  assert.deepEqual(
    model
      .evaluate(discounts.model, discounts.transfer, ["6", "5", "34", "15"], "en")
      .map((row) => row.correct),
    [true, true, true, true],
  );
  assert.deepEqual(
    model
      .evaluate(discounts.model, discounts.transfer, ["34", "5", "6", "15"], "en")
      .map((row) => row.misconception),
    ["final-vs-savings", null, "final-vs-savings", null],
  );
  assert.ok(
    model
      .evaluate(discounts.model, discounts.recovery, ["7/2", "31.5", "6", "18"], "en")
      .every((row) => row.correct),
  );
});

test("tile equivalence is proved by the whole group structure", () => {
  for (let value = tiles.param.min; value <= tiles.param.max; value++) {
    const shown = model.describe(tiles, value);
    assert.equal(shown.value, 2 * value + 6);
    assert.notEqual(shown.value, 2 * value + 3);
  }
  for (const item of [tiles.transfer, tiles.recovery]) {
    const [groups, units, variable] = item.operands;
    const expected = `${groups}${variable} + ${groups * units}`;
    const question = item.questions[0];
    assert.equal(question.choices[question.expected].label.en, expected);
    assert.ok(model.evaluate(tiles.model, item, [String(question.expected)], "en")[0].correct);
    assert.equal(model.evaluate(tiles.model, item, [expected], "en")[0].correct, false);
  }
});
