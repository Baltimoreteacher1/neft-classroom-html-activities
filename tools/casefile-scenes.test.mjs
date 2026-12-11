// Case File scenes: the arithmetic every explainer states, bilingual parity, exclusions and colour contrast.
// Numbers are recomputed here independently of assets/casefile/scenes.mjs, so a typo in either one fails.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CASES, LEVELS } from "../assets/casefile/language-cases.mjs";
import {
  buildScene,
  EXCLUDED_UNITS,
  isExcludedLesson,
  LESSON_TEMPLATE,
  sceneForLesson,
  TEMPLATE_IDS,
  validateScene,
} from "../assets/casefile/scenes.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// 1. Every template is structurally valid and bilingual.
for (const id of TEMPLATE_IDS) {
  const s = buildScene(id);
  assert.deepEqual(validateScene(s), [], `${id} valid`);
  for (const [i, st] of s.steps.entries()) {
    assert.notEqual(st.say.en, st.say.es, `${id} step ${i} has a distinct Spanish line`);
    const nums = (t) => (t.match(/\d+(?:\.\d+)?/g) || []).join(",");
    assert.equal(
      nums(st.say.en),
      nums(st.say.es),
      `${id} step ${i}: same numbers in English and Spanish`,
    );
  }
}

// 2. The stated mathematics, recomputed.
const f = (id, p) => buildScene(id, p).facts;
{
  const x = f("equivalent-ratio", { a: 2, b: 3, k: 3 });
  assert.deepEqual(x.scaled, [6, 9]);
  assert.equal(2 * 9, 3 * 6, "2:3 = 6:9 cross-multiplies");
}
{
  const x = f("percent-whole", { part: 42, pct: 60 });
  assert.equal(x.whole, 70);
  assert.equal(0.6 * 70, 42);
  assert.equal(x.box, 7);
}
{
  const x = f("distributive", { n: 3, m: 4 });
  assert.equal(x.expanded, "3x + 12");
  for (const v of [0, 1, 5, 9]) assert.equal(3 * (v + 4), 3 * v + 12);
}
{
  const x = f("balance-equation", { add: 3, total: 8 });
  assert.equal(x.solution, 5);
  assert.equal(x.solution + 3, 8);
}
{
  const x = f("lcm", { p: 4, q: 6 });
  assert.equal(x.lcm, 12);
  assert.equal((4 * 6) / gcd(4, 6), 12);
  assert.ok(x.multiplesP.includes(12) && x.multiplesQ.includes(12));
  assert.ok(!x.multiplesP.filter((m) => m < 12).some((m) => x.multiplesQ.includes(m)));
}
{
  const x = f("trapezoid-area", { b1: 4, b2: 8, h: 3 });
  assert.equal(x.area, 18);
  assert.equal(x.parallelogram, 36);
  assert.equal(x.parallelogram / 2, x.area);
}
{
  const x = f("fraction-division", { whole: 3, d: 2 });
  assert.equal(x.result, 6);
  assert.equal(3 / (1 / 2), 6);
}
{
  const x = f("mean-leveling", { data: [2, 3, 4, 7] });
  assert.equal(x.mean, 4);
  assert.equal(
    [2, 3, 4, 7].reduce((a, b) => a + b),
    4 * 4,
    "leveling keeps the total",
  );
}

// 3. Family-case-file lesson 4-5 states the same $42 = 60% problem the template draws.
{
  const fam = JSON.parse(read("data/family-case-file/4-5.json"));
  const x = f("percent-whole");
  assert.equal(fam.buildUp.part, x.part);
  assert.equal(fam.buildUp.pct, x.pct);
}

// 4. Mapping: real lessons only, Units 1 and 10 and excluded roots never touched.
const manifest = JSON.parse(read("data/curriculum-manifest.json"));
const ids = new Set(manifest.lessons.map((l) => l.id));
for (const [lesson, tpl] of Object.entries(LESSON_TEMPLATE)) {
  assert.ok(ids.has(lesson), `${lesson} exists in the curriculum manifest`);
  assert.ok(TEMPLATE_IDS.includes(tpl), `${lesson} -> known template`);
  assert.ok(!isExcludedLesson(lesson), `${lesson} is not in an excluded unit`);
}
for (const u of EXCLUDED_UNITS)
  for (const l of manifest.lessons.filter((x) => x.unit === u))
    assert.equal(sceneForLesson(l.id), null, `${l.id} stays untouched`);
assert.equal(sceneForLesson("6-1"), null, "an unmapped lesson gets nothing");

// 5. Scenes never grade, store or fetch.
for (const file of ["assets/casefile/scenes.mjs", "assets/casefile/stage.js"])
  assert.ok(
    !/localStorage|fetch\(|XMLHttpRequest|\.correct\b/.test(read(file)),
    `${file}: no storage, network or grading`,
  );

// 6. Contrast (WCAG AA 4.5:1) for every text/background pair the card draws.
const lum = (hex) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
for (const [fg, bg, what] of [
  ["#18181c", "#f4f1e8", "ink on paper"],
  ["#ffffff", "#18181c", "white on ink button"],
  ["#18181c", "#ecd628", "ink on yellow tag"],
  ["#ffffff", "#2c3e63", "white on navy box"],
  ["#18181c", "#ffffff", "ink on white help"],
])
  assert.ok(ratio(fg, bg) >= 4.5, `${what} ${ratio(fg, bg).toFixed(2)}:1`);

// 7. Language cases: both languages complete, every clue has a role, the board has evidence and a distractor, three support levels.
for (const c of Object.values(CASES)) {
  for (const v of [c.title, c.question, c.claim, c.done])
    assert.ok(v.en && v.es && v.en !== v.es, `${c.id}: bilingual text`);
  assert.equal(LEVELS.length, 3);
  assert.ok(
    c.clues.filter((k) => k.role === "supports").length >= 2,
    `${c.id}: at least two supporting clues`,
  );
  assert.ok(
    c.clues.some((k) => k.role === "unrelated"),
    `${c.id}: has a distractor`,
  );
  for (const k of c.clues) {
    assert.ok(["supports", "context", "unrelated"].includes(k.role));
    for (const f of ["word", "sentence", "link"])
      assert.ok(k[f].en && k[f].es, `${c.id}/${k.id}.${f}`);
  }
  for (const lv of [1, 2]) {
    const o = c.say[lv].options;
    assert.ok(
      o.some((x) => x.ok) && o.some((x) => !x.ok),
      `${c.id} level ${lv}: right and wrong options`,
    );
  }
  const supportWords = new Set(c.clues.filter((k) => k.role === "supports").map((k) => k.word.en));
  for (const o of c.say[2].options)
    assert.equal(o.ok, supportWords.has(o.t.en), `${c.id}: level 2 key matches clue roles`);
  assert.equal(c.say[3].checks.length, 3);
}

console.log(
  `casefile-scenes: ${TEMPLATE_IDS.length} templates, ${Object.keys(LESSON_TEMPLATE).length} lessons mapped, all checks passed`,
);
