import assert from "node:assert/strict";
import test from "node:test";
import {
  appendConnector,
  calibrate,
  calibrationHTML,
  confidenceHTML,
  hasConnector,
  stretchHTML,
  stretchOptions,
  unusedVocab,
} from "../access-practice-lab/src/future-language/boost.js";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { toHtml } from "../access-practice-lab/src/util.js";

const mission = ALL_MISSIONS.find((m) => m.keyLanguageUse === "Explain");

test("calibrate compares feeling with result and ignores empty answers", () => {
  assert.equal(calibrate(3, { status: "strong" }), "match");
  assert.equal(calibrate(3, { status: "needs-content-repair" }), "over");
  assert.equal(calibrate(1, { status: "strong" }), "under");
  assert.equal(calibrate(2, { status: "partial" }), "match");
  assert.equal(calibrate(0, { status: "strong" }), null);
  assert.equal(calibrate(3, { status: "empty" }), null);
  assert.equal(calibrate(3, null), null);
});

test("stretch offers connectors only for a real answer that has none", () => {
  assert.deepEqual(stretchOptions(mission, ""), []);
  assert.deepEqual(stretchOptions(mission, "plants grow"), []);
  assert.deepEqual(stretchOptions(mission, "Plants grow because they need light."), []);
  assert.ok(hasConnector("First we mix it"));
  const opts = stretchOptions(mission, "The plant grows tall.");
  assert.ok(opts.length >= 2 && opts.includes("because"));
});

test("appendConnector ends the sentence open for the student to finish", () => {
  assert.equal(
    appendConnector("The plant grows tall.", "because"),
    "The plant grows tall because ",
  );
  assert.equal(appendConnector("   ", "because"), "");
});

test("every mission can stretch and name unused vocabulary without filling it in", () => {
  for (const m of ALL_MISSIONS) {
    assert.ok(stretchOptions(m, "The thing happens in the place.").length >= 2, m.id);
    const missing = unusedVocab(m, "The thing happens in the place.");
    assert.ok(missing.length >= 1, m.id);
    for (const mode of ["en", "es", "bi"]) {
      const out = toHtml(stretchHTML(makeI18n(mode), m, "The thing happens in the place."));
      assert.match(out, /data-fl-stretch="/);
      assert.ok(!out.includes("undefined"), m.id);
    }
  }
});

test("sure-meter marks only the chosen level and shows no markup for nothing to compare", () => {
  const out = toHtml(confidenceHTML(makeI18n("en"), 2));
  assert.equal(out.match(/aria-pressed="true"/g).length, 1);
  assert.equal(out.match(/data-fl-sure=/g).length, 3);
  assert.equal(toHtml(calibrationHTML(makeI18n("en"), 0, { status: "strong" })), "");
  assert.match(
    toHtml(calibrationHTML(makeI18n("en"), 3, { status: "needs-content-repair" })),
    /fl-calibration--over/,
  );
});

import {
  curveballPassed,
  gardenHTML,
  gardenSize,
  growGarden,
  rollCurveball,
  wordsUsed,
} from "../access-practice-lab/src/future-language/twist.js";

test("curveball needs a longer answer with a new linking word, and is stable per mission", () => {
  const first = rollCurveball(mission);
  assert.deepEqual(rollCurveball(mission), first);
  assert.ok(first.twist.en && first.twist.es && first.ask.en);
  assert.equal(
    curveballPassed("Explain", "Plants grow.", "Plants grow because they need light and water.")
      .passed,
    true,
  );
  assert.equal(curveballPassed("Explain", "Plants grow.", "Plants grow a lot.").passed, false);
  assert.equal(
    curveballPassed("Explain", "Plants grow because light.", "Plants grow because light so.")
      .passed,
    false,
  );
  assert.equal(
    curveballPassed(
      "Explain",
      "Plants grow because of light.",
      "Plants grow because of light and many other things.",
    ).passed,
    false,
  );
});

test("every mission has a twist for its language use", () => {
  for (const m of ALL_MISSIONS) {
    const c = rollCurveball(m);
    assert.ok(c.twist.en && c.twist.es && c.targets.length >= 3, m.id);
  }
});

test("garden grows each used word once per session, caps at bloom, and stays out of unused words", () => {
  const m = ALL_MISSIONS[0];
  const used = wordsUsed(m, `I think ${m.vocabulary[0].word} matters.`);
  assert.deepEqual(used, [m.vocabulary[0].word]);
  const seen = new Set();
  let g = growGarden({ words: {}, curveballs: 0 }, used, seen);
  assert.equal(g.garden.words[used[0]], 1);
  g = growGarden(g.garden, used, seen);
  assert.equal(g.grown.length, 0);
  for (let i = 0; i < 5; i++) g = growGarden(g.garden, used, new Set());
  assert.equal(g.garden.words[used[0]], 3);
  assert.equal(gardenSize(g.garden), 1);
  for (const mode of ["en", "es", "bi"]) {
    const out = toHtml(gardenHTML(makeI18n(mode), m, g.garden));
    assert.equal(out.match(/class="fl-bloom( is-new)?"/g).length, m.vocabulary.length);
    assert.ok(out.includes("<svg") && !out.includes("&lt;svg") && !out.includes("undefined"));
  }
});
