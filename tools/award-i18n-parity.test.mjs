import assert from "node:assert/strict";
import test from "node:test";
import { AWARD_STRINGS, formatAwardString } from "../shared/award/i18n-registry.js";
import { SKILL_GRAPH } from "../shared/award/skill-graph.js";

const placeholders = (str) =>
  [...String(str).matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(",");

test("every AWARD_STRINGS entry has English and neutral Spanish twin with matching placeholders", () => {
  const failures = [];
  for (const [key, entry] of Object.entries(AWARD_STRINGS)) {
    if (!entry?.en?.trim()) failures.push(`${key}: missing English`);
    if (!entry?.es?.trim()) failures.push(`${key}: missing Spanish`);
    if (entry.en === entry.es) failures.push(`${key}: Spanish is identical to English`);
    if (placeholders(entry.en) !== placeholders(entry.es)) {
      failures.push(
        `${key}: placeholder mismatch (${placeholders(entry.en)} vs ${placeholders(entry.es)})`,
      );
    }
    if (typeof entry.needs_review !== "boolean") {
      failures.push(`${key}: missing needs_review boolean`);
    }
  }
  assert.deepEqual(failures, []);
});

test("every skill graph node has both English and Spanish I-can statements", () => {
  for (const node of SKILL_GRAPH) {
    assert.ok(node.canDoEn?.trim(), `Missing canDoEn on ${node.id}`);
    assert.ok(node.canDoEs?.trim(), `Missing canDoEs on ${node.id}`);
    assert.notEqual(node.canDoEn, node.canDoEs, `Identical EN/ES on ${node.id}`);
  }
});

test("formatAwardString supports en, es, and bi modes", () => {
  assert.match(
    formatAwardString("sayit.duelPrompt", "en", { target: "SHEEP", contrast: "SHIP" }),
    /SHEEP.*SHIP/,
  );
  assert.match(
    formatAwardString("sayit.duelPrompt", "es", { target: "SHEEP", contrast: "SHIP" }),
    /robot escuche SHEEP/,
  );
  assert.match(formatAwardString("award.notice.notWida", "bi"), /WIDA ACCESS.*\/.*WIDA ACCESS/);
});
