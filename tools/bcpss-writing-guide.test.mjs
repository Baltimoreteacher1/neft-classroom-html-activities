// Writing Lab teaching layer (bcpss-teachers/writing-lab/wl-guide-*.js): the mini-lessons, their Spanish, the
// sentence frames, the transition glosses, and a worked example for every step of every unit. Plain node assertions.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  CONFER,
  CRITERIA,
  LESSONS,
  LEVEL_GUIDE,
  PACING,
  STEP_ES,
  TRANSITION_ES,
} from "../bcpss-teachers/writing-lab/wl-guide-content.js";
import { exampleRows, modelSentences } from "../bcpss-teachers/writing-lab/wl-guide-examples.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const STEPS = [
  "audience",
  "notes",
  "bbs",
  "expand",
  "frag",
  "appos",
  "sub",
  "plan",
  "draft",
  "revise",
  "mpo",
];
const LEVELS = ["l1_2", "l3_4", "l5_6"];
const blanks = (s) => (String(s).match(/___/g) || []).length;
const pair = (p, where) => {
  assert.ok(Array.isArray(p) && p.length === 2, `${where}: needs [English, Spanish]`);
  for (const t of p)
    assert.ok(typeof t === "string" && t.trim().length > 2, `${where}: empty text`);
};

// Hands-on tool steps (Mentor Sentence Lab, Sentence Gym; 6715e64f98) teach by doing: they carry a Spanish header
// but no "Learn it" card, and learnCard() renders nothing for them. Decided 2026-12-06 (Joel delegated the call).
const TOOL_STEPS = ["mentor", "gym"];

// Every lesson step has a mini-lesson and a Spanish header, and nothing is left half-translated.
assert.deepEqual(Object.keys(LESSONS).sort(), [...STEPS].sort());
assert.deepEqual(Object.keys(STEP_ES).sort(), [...STEPS, ...TOOL_STEPS].sort());
for (const key of TOOL_STEPS) {
  assert.equal(LESSONS[key], undefined, `${key}: a tool step has no half-built mini-lesson`);
  assert.equal(STEP_ES[key].length, 3, `${key}: Spanish title, strategy, why`);
  STEP_ES[key].forEach((t) => assert.ok(t.trim().length > 2, `${key}: empty Spanish header`));
}
for (const key of STEPS) {
  const L = LESSONS[key];
  pair(L.goal, `${key}.goal`);
  pair(L.watch, `${key}.watch`);
  pair(L.stuck, `${key}.stuck`);
  assert.equal(L.how.length, 3, `${key}: three how-to steps`);
  L.how.forEach((p, i) => pair(p, `${key}.how[${i}]`));
  assert.equal(STEP_ES[key].length, 3, `${key}: Spanish title, strategy, why`);
  for (const level of LEVELS) {
    const frames = L.frames?.[level];
    assert.ok(frames?.length >= 1, `${key}.${level}: needs sentence frames`);
    for (const f of frames) {
      pair(f, `${key}.${level} frame`);
      // The Spanish frame leaves the same number of blanks, so a student can map one to the other.
      assert.equal(blanks(f[0]), blanks(f[1]), `${key}.${level}: blanks differ in "${f[0]}"`);
      assert.ok(blanks(f[0]) >= 1, `${key}.${level}: frame has no blank "${f[0]}"`);
    }
  }
}
for (const level of LEVELS) pair(LEVEL_GUIDE[level], `LEVEL_GUIDE.${level}`);
CRITERIA.forEach((p, i) => pair(p, `CRITERIA[${i}]`));
assert.ok(PACING.length >= 3 && CONFER.length >= 3);

// Transition glosses: keys are normalized the way the lookup normalizes, and values are non-empty Spanish.
for (const [k, v] of Object.entries(TRANSITION_ES)) {
  assert.equal(
    k,
    k.toLowerCase().replace(/[,.]$/, "").trim(),
    `gloss key "${k}" is not normalized`,
  );
  assert.ok(v.trim().length > 0, `gloss for "${k}" is empty`);
}

// Every unit's own data yields a worked example for every step it shows, at every level.
const dir = join(ROOT, "db/seeds/bcpss/v2/writing");
const units = readdirSync(dir).filter((f) => f.endsWith(".mjs"));
assert.ok(units.length >= 150, `expected the full writing set, found ${units.length}`);
let transitions = 0;
let glossed = 0;
for (const file of units) {
  const w = (await import(pathToFileURL(join(dir, file)).href)).default;
  const id = file.replace(".mjs", "");
  for (const key of STEPS) {
    if (key === "mpo" && !w.mpo) continue; // the essay plan exists for grades 5-8 only
    if (key === "draft") {
      for (const level of LEVELS)
        assert.ok(modelSentences(w, level).length >= 1, `${id}.${level}: no model sentences`);
      continue;
    }
    for (const level of LEVELS) {
      const rows = exampleRows(key, w, level)?.filter((r) => r[2]);
      assert.ok(rows?.length >= 2, `${id}.${key}.${level}: worked example has under two rows`);
      for (const [en, es, text] of rows) {
        assert.ok(en && es, `${id}.${key}: row label needs English and Spanish`);
        assert.ok(String(text).trim().length > 0, `${id}.${key}: empty example text`);
      }
    }
  }
  for (const t of w.transitions || []) {
    transitions++;
    if (TRANSITION_ES[String(t).toLowerCase().replace(/[,.]$/, "").trim()]) glossed++;
  }
}
// Most transitions across the set carry a Spanish gloss; the rest are unit-specific phrases.
assert.ok(
  glossed / transitions >= 0.95,
  `transition glosses cover ${((100 * glossed) / transitions).toFixed(1)}%`,
);

console.log(
  `bcpss-writing-guide: all assertions passed (${units.length} units, ${glossed}/${transitions} transitions glossed)`,
);
