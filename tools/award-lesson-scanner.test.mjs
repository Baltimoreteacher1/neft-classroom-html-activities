import assert from "node:assert/strict";
import test from "node:test";
import {
  buildLabelQrSvg,
  buildPrintablePacketHtml,
  CLASSROOM_LABELS,
  scanLessonText,
} from "../shared/award/lesson-scanner-engine.js";

test("Lesson Language Scanner handles a 1,500-word passage locally in < 2 seconds", () => {
  const chunk =
    "During photosynthesis and evaporation in the ecosystem, students analyze the variable and compare the fraction ratio. On the other hand, the data was recorded carefully in a very long sentence that explains how thermal energy causes rapid molecular movement across every layer of the ocean because temperature changes density. ";
  const passage = chunk.repeat(32); // > 1,500 words
  const res = scanLessonText(passage);
  assert.ok(res.wordCount >= 1500, `expected >= 1500 words, got ${res.wordCount}`);
  assert.ok(res.elapsedMs < 2000, `took ${res.elapsedMs}ms, must be < 2000ms`);
  assert.ok(res.tier2.some((v) => v.word === "analyze"));
  assert.ok(res.tier3.some((v) => v.word === "evaporation" && v.cognate));
  assert.ok(res.hotSpots.passives.length > 0);
  assert.ok(res.hotSpots.longClauses.length > 0);
  assert.ok(res.hotSpots.idioms.some((i) => i.phrase === "on the other hand"));
  assert.equal(res.questions.length, 3);
  assert.equal(res.framesByPld.length, 3);
  assert.match(buildPrintablePacketHtml(res), /Bilingual Word Wall/);
});

test("Classroom Label Kit generates valid SVG QR codes", () => {
  assert.ok(CLASSROOM_LABELS.length >= 16);
  const svg = buildLabelQrSvg(CLASSROOM_LABELS[0]);
  assert.match(svg, /<svg[^>]+viewBox/);
  assert.match(svg, /<path d="/);
});
