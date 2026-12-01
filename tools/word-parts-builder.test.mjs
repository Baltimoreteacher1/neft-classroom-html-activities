import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import {
  bindWordPartsBuilder,
  wordPartsBuilderEnabled,
  wordPartsBuilderPanel,
} from "../bcpss-teachers/vocab-word-parts-builder-view.js";
import {
  huntMatches,
  parseParts,
  scoreBuild,
  wordPartsAllowed,
} from "../shared/bcpss/word-parts-builder.mjs";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
globalThis.document = dom.window.document;
globalThis.window = dom.window;

test("wordPartsAllowed: only the real 'reviewed' state unlocks it (negative control)", () => {
  assert.equal(wordPartsAllowed("reviewed"), true);
  assert.equal(wordPartsAllowed("draft"), false);
  assert.equal(wordPartsAllowed(undefined), false);
  assert.equal(wordPartsAllowed(null), false);
});

test("parseParts: splits a real authored string into ordered {morph, gloss} pairs", () => {
  assert.deepEqual(parseParts("de- (apart) + compose (put together)"), [
    { morph: "de-", gloss: "apart" },
    { morph: "compose", gloss: "put together" },
  ]);
  assert.equal(parseParts("tri- (three) + angle").length, 2);
});

test("parseParts negative control: malformed or absent data never produces a guessed split", () => {
  assert.deepEqual(parseParts("ratio"), []);
  assert.deepEqual(parseParts(""), []);
  assert.deepEqual(parseParts(undefined), []);
  assert.deepEqual(parseParts("de- apart + compose (put together)"), []); // one malformed piece
});

test("scoreBuild: exact ordered match passes, wrong order fails, nothing invented when no data", () => {
  const partsString = "de- (apart) + compose (put together)";
  assert.equal(scoreBuild(partsString, ["de-", "compose"]).ok, true);
  assert.equal(scoreBuild(partsString, ["compose", "de-"]).ok, false);
  assert.equal(scoreBuild(partsString, ["de-"]).ok, false);
  assert.equal(scoreBuild("ratio", ["ratio"]).reason, "no_parts_data");
});

test("huntMatches: finds terms sharing a real morph, never matches itself, never invents", () => {
  const hits = huntMatches("decompose", "de- (apart) + compose (put together)", {
    decomposer: "de- (apart) + compose (put together) + -er (one who)",
    triangle: "tri- (three) + angle",
    decompose: "de- (apart) + compose (put together)", // itself — must be excluded
  });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].term, "decomposer");
  assert.deepEqual(hits[0].shared, ["de-", "compose"]);
});

test("huntMatches negative control: a term with no parsable parts data finds nothing", () => {
  assert.deepEqual(huntMatches("ratio", "ratio", { triangle: "tri- (three) + angle" }), []);
});

test("flag: bcpss_word_parts_builder ships dark (default false), override wins when passed", () => {
  assert.equal(wordPartsBuilderEnabled(), false);
  assert.equal(wordPartsBuilderEnabled(true), true);
  assert.equal(wordPartsBuilderEnabled(false), false);
});

test("wordPartsBuilderPanel negative controls: renders nothing when flag off, unreviewed, or no parts data", () => {
  const str = "de- (apart) + compose (put together)";
  assert.equal(wordPartsBuilderPanel("decompose", str, {}, "reviewed", false), "");
  assert.equal(wordPartsBuilderPanel("decompose", str, {}, "draft", true), "");
  assert.equal(wordPartsBuilderPanel("ratio", "ratio", {}, "reviewed", true), "");
});

test("wordPartsBuilderPanel + bindWordPartsBuilder: tapping the real parts in order builds the word; wrong order resets", () => {
  const str = "de- (apart) + compose (put together)";
  const html = wordPartsBuilderPanel("decompose", str, {}, "reviewed", true);
  assert.ok(html.includes("vs-wp-builder"));
  const root = document.createElement("div");
  root.innerHTML = html;
  document.body.append(root);
  bindWordPartsBuilder(root);
  const [first, second] = root.querySelectorAll("[data-wp-piece]");
  const built = root.querySelector("[data-wp-built]");

  second.click(); // wrong order first
  assert.equal(built.textContent, "Try again, starting from the first part.");
  assert.equal(first.disabled, false);

  first.click();
  assert.equal(built.textContent, "de-");
  second.click();
  assert.equal(built.textContent, "decompose ✓");
});
