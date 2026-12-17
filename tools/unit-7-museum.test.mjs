#!/usr/bin/env node
// Zero Point, the Unit 7 museum (curriculum/unit-7-museum): graders, generators, mastery, saved progress,
// bilingual text and lesson metadata. Every answer key is re-derived from the English prompt by an independent
// reader (tools/lib/zero-point-solver.mjs) and judged with exact fractions.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GALLERIES, SAVE_KEY, WORDS } from "../curriculum/unit-7-museum/src/data/museum.mjs";
import { grade, gradeRectangle, isBlank } from "../curriculum/unit-7-museum/src/grading/grade.mjs";
import {
  finishWorked,
  freshGallery,
  hasMastery,
  recordAnswer,
} from "../curriculum/unit-7-museum/src/grading/mastery.mjs";
import { tables, text } from "../curriculum/unit-7-museum/src/i18n/i18n.mjs";
import {
  formatPt,
  formatQ,
  parsePair,
  parseRational,
  q,
  snap,
  toNum,
} from "../curriculum/unit-7-museum/src/math/rational.mjs";
import { adaptBank } from "../curriculum/unit-7-museum/src/problems/bank.mjs";
import {
  challengeItem,
  challengeLength,
  dailyItems,
  dayKey,
  findItem,
  LESSONS,
  makeItem,
  practiceItem,
  vaultItem,
} from "../curriculum/unit-7-museum/src/problems/index.mjs";
import { WORKED } from "../curriculum/unit-7-museum/src/problems/worked.mjs";
import {
  chooseSave,
  freshSave,
  isOpen,
  lowerDone,
  sanitize,
} from "../curriculum/unit-7-museum/src/state.mjs";
import { judge } from "./lib/zero-point-judge.mjs";
import { covered, derive } from "./lib/zero-point-solver.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "curriculum/unit-7-museum/src");
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
let checks = 0;
const ok = (v, msg) => {
  checks++;
  assert.ok(v, msg);
};
const same = (a, b, msg) => {
  checks++;
  assert.deepEqual(a, b, msg);
};

// --- numbers: equivalent forms read as one value ---------------------------------------------------------------
for (const s of ["-0.5", "−0.5", "-1/2", "−1/2", "-½", "-.5", " -0.50 ", "-2/4"])
  same(parseRational(s), [-1, 2], s);
for (const s of ["-1 3/4", "−1.75", "-7/4", "-1¾"]) same(parseRational(s), [-7, 4], s);
for (const s of ["", "abc", "1/0", "--2", "1 2", "3/4/5", "2e3"])
  same(parseRational(s), null, `rejects ${s}`);
for (const s of ["(3,-2)", "3, −2", " ( 3 , -2 ) ", "3,-2", "(3.0, -4/2)"])
  same(
    parsePair(s),
    [
      [3, 1],
      [-2, 1],
    ],
    s,
  );
for (const s of ["3", "(3)", "3,", "(1,2,3)", "a,b"]) same(parsePair(s), null, `rejects pair ${s}`);
same(snap(-1.62, q(1, 4)), [-3, 2], "snaps to the nearest fourth");
same(formatQ([-7, 4], "mix"), "−1 3/4");
same(
  formatPt([
    [-5, 2],
    [3, 1],
  ]),
  "(−2.5, 3)",
);

// --- every generator, level and assembled run -------------------------------------------------------------------
const SAMPLES = 220;
const used = new Set();
const codes = new Set();
const walk = (o) => {
  if (!o || typeof o !== "object") return;
  if (typeof o.k === "string" && o.p && !Array.isArray(o.p)) {
    used.add(o.k);
    for (const L of ["en", "es"]) {
      const line = text(o, L);
      assert.ok(!/\{|undefined|NaN|null/.test(line), `${o.k} ${L}: ${line}`);
    }
  }
  for (const v of Object.values(o)) walk(v);
};
const onGrid = (item) => {
  const v = item.show;
  const a = item.answer;
  if (item.type === "place")
    assert.ok(
      (toNum(a) >= v.min &&
        toNum(a) <= v.max &&
        Number.isInteger(toNum(a) / toNum(v.snap ?? v.tick) + 0)) ||
        Math.abs(
          toNum(a) / toNum(v.snap ?? v.tick) - Math.round(toNum(a) / toNum(v.snap ?? v.tick)),
        ) < 1e-9,
      `${item.id} can be placed`,
    );
  if (item.type === "plot")
    for (const c of a)
      assert.ok(
        Math.abs(toNum(c)) <= v.max &&
          Math.abs(toNum(c) / toNum(v.snap) - Math.round(toNum(c) / toNum(v.snap))) < 1e-9,
        `${item.id} can be plotted`,
      );
  for (const p of v?.points ?? [])
    for (const c of p.p) assert.ok(Math.abs(toNum(c)) <= v.max, `${item.id} point on the grid`);
  for (const p of v?.marks ?? [])
    assert.ok(toNum(p.v) >= v.min && toNum(p.v) <= v.max, `${item.id} mark on the line`);
};
const rightAnswer = (item) => {
  if (item.type === "sort") return Object.fromEntries(item.cards.map((c) => [c.id, c.truth]));
  if (item.type === "design") return item.sample;
  if (item.type === "number") return formatQ(item.answer);
  if (item.type === "pair") return formatPt(item.answer);
  return item.answer;
};
function check(item) {
  for (const s of derive(item))
    assert.ok(judge(s), `${item.id}: "${text(item.prompt, "en")}" key fails ${JSON.stringify(s)}`);
  same(grade(item, rightAnswer(item)).ok, true, `${item.id} accepts its own key`);
  for (const t of item.traps ?? []) {
    const r = grade(
      item,
      item.type === "number" ? formatQ(t.v) : item.type === "pair" ? formatPt(t.v) : t.v,
    );
    assert.ok(!r.ok && r.code === t.code, `${item.id} trap ${t.code} graded ${JSON.stringify(r)}`);
    codes.add(t.code);
  }
  if (item.type === "choice") {
    same(
      new Set(item.options.map((o) => text(o.text, "en"))).size,
      item.options.length,
      `${item.id} options differ`,
    );
    for (const o of item.options)
      if (o.id !== item.answer) {
        ok(!grade(item, o.id).ok && o.code, `${item.id} distractor has a reason`);
        codes.add(o.code);
      }
  }
  for (const c of item.cards ?? []) if (c.code) codes.add(c.code);
  codes.add(item.fallback);
  if (item.show) onGrid(item);
  walk(item);
}
for (const [lesson, set] of Object.entries(LESSONS)) {
  for (const gen of Object.keys(set)) {
    ok(covered.includes(`${lesson}/${gen}`), `${lesson}/${gen} has an independent reading`);
    const seen = new Set();
    for (let i = 0; i < SAMPLES; i++) {
      const item = makeItem(lesson, gen, 1 + (i % 3), `t${i}`);
      check(item);
      seen.add(
        text(item.prompt, "en") +
          JSON.stringify(item.answer) +
          (item.cards ?? []).map((c) => (c.text ? text(c.text, "en") : "")).join() +
          JSON.stringify(item.pair ?? ""),
      );
    }
    ok(seen.size >= (gen === "zero" ? 4 : 8), `${lesson}/${gen} gives fresh items (${seen.size})`);
    same(
      makeItem(lesson, gen, 2, "x"),
      makeItem(lesson, gen, 2, "x"),
      `${lesson}/${gen} is seeded`,
    );
  }
  for (let s = 0; s < 30; s++) {
    for (let i = 0; i < challengeLength(lesson); i++) check(challengeItem(lesson, s, i, s % 3));
    for (let i = 0; i < 3; i++) check(findItem(lesson, s, i));
    let last = null;
    for (let n = 0; n < 12; n++) {
      const { gen } = practiceItem(lesson, s, n);
      ok(gen !== last, `${lesson} practice never repeats a type back to back`);
      last = gen;
    }
  }
}
for (let s = 0; s < 20; s++) for (let i = 0; i < 9; i++) check(vaultItem(s, i));
for (let d = 1; d <= 28; d++) {
  const day = dayKey(new Date(2026, 1, d));
  const set = dailyItems(day);
  same(set.length, 5);
  same(new Set(set.map((x) => x.lesson)).size, 5, "the Daily Request mixes five floors");
  same(set, dailyItems(day), "everyone gets the same Daily Request");
  for (const item of set) check(item);
}

// --- misconceptions get their own code --------------------------------------------------------------------------
const num = {
  type: "number",
  answer: q(-6),
  traps: [{ v: q(6), code: "sign-flip" }],
  fallback: "check",
};
same(grade(num, "6").code, "sign-flip");
same(grade(num, "-6.0").ok, true);
ok(
  isBlank(grade(num, "")) && isBlank(grade(num, "six")),
  "blank and unreadable answers are never logged",
);
const spec = { area: 12, quadrant: 2 };
const rect = (...p) => p.map(([x, y]) => [q(x), q(y)]);
same(gradeRectangle(spec, rect([-5, 1], [-1, 1], [-1, 4], [-5, 4])).ok, true);
same(gradeRectangle(spec, rect([5, 1], [1, 1], [1, 4], [5, 4])).code, "wrong-quadrant");
same(gradeRectangle(spec, rect([-5, 1], [-1, 1], [-1, 4], [-5, 5])).code, "not-rectangle");
same(gradeRectangle(spec, rect([-5, 1], [-3, 1], [-3, 5], [-5, 5])).code, "perimeter-area");

// --- mastery ----------------------------------------------------------------------------------------------------
let g = finishWorked(freshGallery());
for (const r of [1, 0, 1]) g = recordAnswer(g, !!r, r ? null : "sign-flip");
same([g.stage, g.log.length, g.lit, g.misses], ["independent", 0, false, { "sign-flip": 1 }]);
for (const r of [1, 1, 0, 1, 1]) g = recordAnswer(g, !!r, "xy-swap");
same(g.lit, false, "two in a row is not enough");
g = recordAnswer(g, true);
same(g.lit, true, "three in a row lights the floor");
same(recordAnswer(g, false, "check").lit, true, "a lit floor stays lit");
ok(
  hasMastery([1, 1, 0, 1, 1, 1, 1, 0]) === false && hasMastery([0, 1, 1, 1, 1, 1, 1, 1]),
  "80% of the last 8",
);

// --- saved progress ---------------------------------------------------------------------------------------------
const save = freshSave();
same(sanitize(JSON.parse(JSON.stringify(save))), save, "a save survives a round trip");
for (const bad of [null, 7, "x", {}, { v: 2 }, { v: 1, galleries: 4, daily: [], settings: "no" }])
  same(Object.keys(sanitize(bad).galleries).length, 9, "a damaged save opens");
same(
  sanitize({ ...save, name: "A Student", galleries: { "7-1": { note: "text", lit: true } } })
    .galleries["7-1"].lit,
  true,
);
ok(
  !/name|note|student/i.test(
    JSON.stringify(sanitize({ ...save, name: "x", note: "y", student: "z" })),
  ),
  "the save keeps no names or notes",
);
ok(
  !isOpen(save, 1) &&
    !isOpen(save, -4) &&
    isOpen(save, 0) &&
    isOpen(save, -3) &&
    isOpen(save, 3, true),
  "floors open in story order",
);
for (const id of ["7-1", "7-2", "7-3", "7-4"]) save.galleries[id].lit = true;
ok(lowerDone(save) && !isOpen(save, 1), "the upper floors wait for the turn");
save.turn = true;
ok(isOpen(save, 1));
same(
  chooseSave({ id: "a", at: 9 }, { id: "a", at: 5 }).at,
  9,
  "a newer local save of the same visit wins",
);
same(
  chooseSave({ id: "a", at: 9 }, { id: "b", at: 5 }).id,
  "b",
  "a resumed visit replaces a different one",
);
same(SAVE_KEY, "nt-unit7-museum-v1");

// --- lesson facts come from the lessons --------------------------------------------------------------------------
const es = json("data/family-homework-titles-es.json");
for (const gal of GALLERIES) {
  const cfg = json(`lessons/${gal.id}/config.json`);
  same(
    [gal.title, gal.standard, gal.titleEs],
    [cfg.title, cfg.standard, es[gal.id]],
    `${gal.id} metadata matches its lesson`,
  );
  same(WORKED[gal.id].length, 3);
}
walk(WORKED);
const bank = adaptBank(json("data/word-problems/unit-7.json"));
for (const [lesson, list] of Object.entries(bank)) {
  ok(list.length > 0, `${lesson} has word problems`);
  for (const item of list) {
    same(grade(item, rightAnswer(item)).ok, true, `${lesson} story ${item.story}`);
    for (const t of item.traps ?? [])
      ok(!grade(item, formatQ(t.v)).ok, `${lesson} story ${item.story} trap`);
    for (const s of item.verify)
      if (!/[a-zA-Z]/.test(s.a.replace(/Abs/g, "")) && !/[|^%]/.test(s.a))
        ok(judge(s), `${lesson} story ${item.story} ${JSON.stringify(s)}`);
  }
}

// --- English and Spanish ------------------------------------------------------------------------------------------
const names = (s) =>
  [...s.matchAll(/\{(\w+)\}/g)]
    .map((x) => x[1])
    .sort()
    .join();
const digits = (s) => [...new Set(s.match(/\d+/g) ?? [])].sort().join();
same(Object.keys(tables.en), Object.keys(tables.es), "both languages have every string");
for (const k of Object.keys(tables.en)) {
  same(names(tables.es[k]), names(tables.en[k]), `${k} uses the same values`);
  same(digits(tables.es[k]), digits(tables.en[k]), `${k} uses the same numbers`);
}
for (const c of codes) ok(`h.${c}` in tables.en, `hint for ${c}`);
for (const c of [
  "reversed",
  "order-scan",
  "claims",
  "not-rectangle",
  "wrong-quadrant",
  "wrong-area",
  "perimeter-area",
  "placing",
  "corners",
])
  ok(`h.${c}` in tables.en, `hint for ${c}`);
const literal = new Set();
const files = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(join(d, f.name)) : f.name.endsWith(".mjs") ? [join(d, f.name)] : [],
  );
let source = "";
for (const f of files(SRC)) {
  const body = readFileSync(f, "utf8");
  source += body;
  ok(body.split("\n").length <= 500, `${f} stays under 500 lines`);
  for (const m of body.matchAll(/["`]([a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9-]+)+)["`]/g))
    if (!/\.(mjs|json)$/.test(m[1])) literal.add(m[1]);
}
for (const k of literal) ok(k in tables.en, `string ${k} exists`);
for (const gal of GALLERIES) {
  const n = gal.id.split("-")[1];
  for (const k of [
    gal.name,
    gal.challenge,
    `g${n}.goal`,
    `ch.${n}.intro`,
    `ch.${n}.end`,
    `nil.up.${n}`,
    `frame.${n}.1`,
    `frame.${n}.3`,
    `find.${gal.id}.1`,
    `find.${gal.id}.3`,
  ])
    ok(k in tables.en, k);
}
for (const w of WORDS) ok(`word.${w}` in tables.en && `def.${w}` in tables.en, w);
ok(
  !/\bfetch\(|sendBeacon|XMLHttpRequest/.test(source.replace(/fetcher\(BANK_URL\)/, "")),
  "the museum sends nothing to a server",
);

console.log(
  `unit-7-museum: ${checks} checks passed (${covered.length} generators, ${SAMPLES}+ items each)`,
);
