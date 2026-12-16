import assert from "node:assert/strict";
import { test } from "node:test";
import { SHEET_CSS } from "../scripts/lib/family-takehome-css.mjs";
import { buildTakeHome } from "../scripts/lib/family-takehome-data.mjs";
import { fittedItemCount, listFamilyIds } from "../scripts/lib/family-takehome-files.mjs";

test("no printed sheet puts nearly every right answer under one letter", () => {
  let checked = 0;
  for (const id of listFamilyIds()) {
    const letters = buildTakeHome(id, "en", { items: fittedItemCount(id) })
      .items.map((i) => i.answerLetter)
      .filter(Boolean);
    if (letters.length < 4) continue;
    checked++;
    const most = Math.max(...letters.map((l) => letters.filter((x) => x === l).length));
    assert.ok(most <= letters.length / 2 + 0.5, `${id}: the answers are ${letters.join("")}`);
  }
  assert.ok(checked > 150, `only ${checked} sheets were checked`);
});

test("an answer's number circle is no taller than one answer line", () => {
  const rule = /\.fm-gd-ans > li::before \{([\s\S]*?)\}/.exec(SHEET_CSS)[1];
  const line = 12 * 1.38 + 5; // text line plus the gap under each answer
  assert.match(rule, /box-sizing: border-box/);
  assert.ok(Number(/[ ;]height: ([\d.]+)pt/.exec(rule)[1]) < line);
});
