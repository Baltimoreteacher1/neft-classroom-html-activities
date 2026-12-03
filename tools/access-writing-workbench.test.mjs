#!/usr/bin/env node
import assert from "node:assert/strict";
import test from "node:test";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { toHtml } from "../access-practice-lab/src/util.js";
import {
  replaceSentence,
  sentenceSpans,
  workbenchHTML,
} from "../access-practice-lab/src/views/write-workbench.js";

test("sentence spans preserve exact offsets, trailing fragments, line breaks, and repeated words", () => {
  const text = '  Rain fell. Rain fell.\n\n  "We waited!"\r\nThe path was wet';
  const spans = sentenceSpans(text);
  assert.deepEqual(
    spans.map((s) => s.text),
    ["Rain fell.", "Rain fell.", '"We waited!"', "The path was wet"],
  );
  for (const span of spans) assert.equal(text.slice(span.start, span.end), span.text);
  assert.ok(spans[1].start > spans[0].end);
  assert.equal(sentenceSpans(" \n\t").length, 0);
  assert.equal(sentenceSpans("Price: 2.5 dollars.")[0].text, "Price: 2.5 dollars.");
});

test("replacing a repeated sentence edits only the chosen occurrence and preserves surrounding whitespace", () => {
  const text = "Same.  Same.\nLast";
  const span = sentenceSpans(text)[1];
  assert.equal(replaceSentence(text, span, " Changed. "), "Same.  Changed.\nLast");
  assert.equal(
    replaceSentence(text, sentenceSpans(text)[2], "Last sentence."),
    "Same.  Same.\nLast sentence.",
  );
});

test("replacement refuses stale offsets, blank edits, and invalid ranges", () => {
  const text = "The soil moved.";
  const span = sentenceSpans(text)[0];
  assert.equal(replaceSentence("New. " + text, span, "Rain moved the soil."), null);
  assert.equal(replaceSentence(text, span, " \n "), null);
  assert.equal(replaceSentence(text, { ...span, start: -1 }, "X"), null);
  assert.equal(replaceSentence(text, { ...span, end: text.length + 1 }, "X"), null);
  assert.equal(replaceSentence(text, { start: 0, end: 0, text: "" }, "X"), null);
});

test("independent writing withholds all workbench scaffolds until submission", () => {
  const state = { draft: "The path was wet.", versions: [] };
  assert.equal(toHtml(workbenchHTML(makeI18n("en"), state, "independent", false)), "");
  assert.equal(state.workbench, undefined);
  assert.match(
    toHtml(workbenchHTML(makeI18n("en"), state, "independent", true)),
    /Sentence workbench/,
  );
});

test("student text stays escaped in select, before/after, and textarea", () => {
  const text = '<img src=x onerror="bad()">. </textarea><script>bad()</script>';
  const output = toHtml(workbenchHTML(makeI18n("en"), { draft: text }, "supported", false));
  assert.doesNotMatch(output, /<script>|<img src=x/);
  assert.match(output, /&lt;img/);
  assert.match(output, /data-workbench-revision/);
});

test("pending revision survives draft changes and applying is disabled until reload", () => {
  const state = { draft: "Rain fell. Soil moved." };
  workbenchHTML(makeI18n("en"), state, "supported", false);
  state.workbench.revision = "Heavy rain fell.";
  state.draft = "Rain fell. The soil stayed.";
  const output = toHtml(workbenchHTML(makeI18n("en"), state, "supported", false));
  assert.equal(state.workbench.revision, "Heavy rain fell.");
  assert.equal(state.workbench.snapshot, "Rain fell. Soil moved.");
  assert.match(output, /data-workbench-apply disabled/);
  assert.match(output, /Your draft changed/);
});

test("an unchanged trial follows main draft edits, while saved first versions stay intact", () => {
  const versions = [{ text: "My first draft." }];
  const state = { draft: "Rain fell.", versions };
  workbenchHTML(makeI18n("en"), state, "guided", false);
  state.draft = "Heavy rain fell.";
  workbenchHTML(makeI18n("en"), state, "guided", false);
  assert.equal(state.workbench.selected.text, "Heavy rain fell.");
  assert.equal(state.workbench.revision, "Heavy rain fell.");
  assert.deepEqual(state.versions, [{ text: "My first draft." }]);
});

test("Spanish and bilingual controls include revision guidance and a truthful example", () => {
  const state = { draft: "The path was wet." };
  const spanish = toHtml(workbenchHTML(makeI18n("es"), state, "supported", false));
  const bilingual = toHtml(workbenchHTML(makeI18n("bi"), state, "supported", false));
  assert.match(spanish, /Taller de oraciones/);
  assert.match(spanish, /respaldados por tu fuente/);
  assert.match(bilingual, /Sentence workbench/);
  assert.match(bilingual, /Taller de oraciones/);
  assert.match(bilingual, /After the rain, puddles covered/);
});
