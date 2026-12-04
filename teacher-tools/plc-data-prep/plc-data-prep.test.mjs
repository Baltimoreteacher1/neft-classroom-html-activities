// Run: node teacher-tools/plc-data-prep/plc-data-prep.test.mjs
import assert from "node:assert/strict";
import { buildStudents, detectColumns, guessMax, nameKey, parseDelimited, toNum, toWida } from "./plc-parse.js";
import { draftProtocol } from "./plc-protocol.js";
import { sampleAssessment } from "./plc-sample.js";
import { analyze, bandOf, checkCuts, cutsOf, initials, movement, studentTotal, timeline } from "./plc-score.js";
import { toCsv, toSummaryText } from "./plc-export.js";
import { normalizeAssessment } from "./plc-store.js";

let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  console.log(`ok  ${name}`);
};
const read = (text, roster = []) => {
  const parsed = detectColumns(parseDelimited(text));
  return { parsed, ...buildStudents(parsed, parsed.mapping, roster) };
};

t("numbers: percent signs, blanks and words", () => {
  assert.equal(toNum("85%"), 85);
  assert.equal(toNum("12.5"), 12.5);
  assert.equal(toNum(""), null);
  assert.equal(toNum("ABS"), null);
  assert.equal(toWida("Level 3"), 3);
  assert.equal(toWida("3.4"), 3);
  assert.equal(toWida("none"), 0);
});

t("delimiters: tab, comma, semicolon, quoted commas", () => {
  assert.deepEqual(parseDelimited("a\tb\n1\t2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(parseDelimited("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(parseDelimited('"Chen, Liam",14\n"O""Neil",9'), [["Chen, Liam", "14"], ['O"Neil', "9"]]);
  assert.deepEqual(parseDelimited("﻿Name,Score\r\nAva,18\r\n\r\n"), [["Name", "Score"], ["Ava", "18"]]);
});

t("the old two-column paste still works with no header", () => {
  const r = read("Ava Ramirez, 18\nLiam Chen, 14\nSofia Patel, 20");
  assert.equal(r.parsed.hasHeader, false);
  assert.deepEqual(r.students.map((s) => [s.name, s.score]), [["Ava Ramirez", 18], ["Liam Chen", 14], ["Sofia Patel", 20]]);
  assert.equal(r.max, 20);
});

t("'Last, First, score' with no header keeps the whole name", () => {
  const r = read("Chen, Liam, 14\nPatel, Sofia, 20");
  assert.deepEqual(r.students.map((s) => s.name), ["Chen, Liam", "Patel, Sofia"]);
  assert.deepEqual(r.students.map((s) => s.score), [14, 20]);
});

t("blank scores stay unscored", () => {
  const r = read("Name,Score\nAva,18\nLiam,16\nNoah,\nSofia,x");
  assert.deepEqual(r.students.map((s) => s.score), [18, 16, null, null]);
});

t("headers: first and last name columns, WIDA, language, total", () => {
  const r = read("Last Name,First Name,WIDA Level,Home Language,Total (out of 40)\nChen,Liam,3,Mandarin,30\nPatel,Sofia,Level 5,Hindi,38");
  assert.equal(r.students[0].name, "Liam Chen");
  assert.equal(r.students[0].wida, 3);
  assert.equal(r.students[1].wida, 5);
  assert.equal(r.students[1].lang, "Hindi");
  assert.equal(r.max, 40);
});

t("item columns, skill tags in headers, and a points-possible row", () => {
  const r = read("Student,Q1 [Main idea],Q2 [Main idea],Q3 [Details]\nPoints possible,1,1,2\nAva,1,0,2\nLiam,0,0,1\nClass average,0.5,0,1.5");
  assert.equal(r.items.length, 3);
  assert.deepEqual(r.items.map((i) => [i.label, i.skill, i.max]), [["Q1", "Main idea", 1], ["Q2", "Main idea", 1], ["Q3", "Details", 2]]);
  assert.equal(r.max, 4);
  assert.deepEqual(r.students.map((s) => s.score), [3, 1]);
  assert.equal(r.skipped, 1);
});

t("total column and item columns together: the total column wins", () => {
  const r = read("Name,Q1,Q2,Total\nAva,1,1,2\nLiam,0,1,1");
  assert.equal(r.parsed.mapping.score, 3);
  assert.equal(r.items.length, 2);
  assert.deepEqual(r.students.map((s) => s.score), [2, 1]);
});

t("max points: item totals when the total column adds them up, otherwise the next everyday total", () => {
  assert.equal(read("Name,Q1,Q2,Q3,Total\nAva,1,1,0,2\nLiam,0,1,1,2").max, 3);
  assert.equal(read("Name,Q1,Q2,Total\nAva,1,1,18\nLiam,0,1,12").max, 20);
});

t("roster match ignores order and punctuation, and fills WIDA and language from the class", () => {
  assert.equal(nameKey("Ramirez, Ava"), nameKey("ava  Ramirez"));
  const roster = [{ id: "s1", name: "Ava Ramirez", wida: 2, lang: "Spanish" }, { id: "s2", name: "Liam Chen", wida: 4, lang: "Mandarin" }];
  const r = read("Name,Score\n\"Ramirez, Ava\",18\nLiam Chen,14\nZed Nobody,9", roster);
  assert.equal(r.matched, 2);
  assert.deepEqual(r.unmatched, ["Zed Nobody"]);
  assert.equal(r.students[0].wida, 2);
  assert.equal(r.students[0].id, "s1");
  assert.equal(r.students[2].wida, 0);
});

t("guessMax uses the header, else the next everyday total", () => {
  assert.equal(guessMax([7, 18], "Score (out of 25)"), 25);
  assert.equal(guessMax([7, 18]), 20);
  assert.equal(guessMax([0.5, 0.9]), 1);
  assert.equal(guessMax([88, 71]), 100);
});

t("bands follow the cut scores, boundaries included", () => {
  const cuts = { ex: 90, pr: 70, ap: 55 };
  assert.deepEqual([100, 90, 89.9, 70, 69.9, 55, 54.9, 0].map((p) => bandOf(p, cuts)), ["ex", "ex", "pr", "pr", "ap", "ap", "be", "be"]);
  assert.equal(bandOf(null, cuts), null);
});

t("cut scores: legacy threshold and validation", () => {
  assert.deepEqual(cutsOf({ threshold: 70 }), { ex: 90, pr: 70, ap: 55 });
  assert.deepEqual(cutsOf({ threshold: "80" }), { ex: 90, pr: 80, ap: 65 });
  assert.deepEqual(cutsOf({}), { ex: 90, pr: 70, ap: 55 });
  assert.deepEqual(cutsOf({ cuts: { ex: 95, pr: 75, ap: 50 } }), { ex: 95, pr: 75, ap: 50 });
  assert.equal(checkCuts({ ex: 90, pr: 70, ap: 55 }), "");
  assert.match(checkCuts({ ex: 60, pr: 70, ap: 55 }), /go down/);
  assert.match(checkCuts({ ex: 90, pr: 70, ap: Number.NaN }), /number/);
});

t("analysis of the original shape (no items, no cuts) matches the v1 numbers", () => {
  const a = normalizeAssessment({ id: "x", name: "Quiz", max: 20, threshold: 70, students: [{ name: "A", score: 18 }, { name: "B", score: 14 }, { name: "C", score: 9 }, { name: "D", score: null }] });
  const an = analyze(a);
  assert.equal(an.count, 3);
  assert.equal(an.unscored, 1);
  assert.equal(Math.round(an.avgPct), 68);
  assert.equal(an.median, 70);
  assert.deepEqual(["ex", "pr", "ap", "be"].map((k) => an.bands[k].length), [1, 1, 0, 1]);
  assert.equal(an.atProf, 2);
});

t("normalize keeps old text as the teacher's own and marks empty fields as drafts", () => {
  const a = normalizeAssessment({ id: "x", strengths: "Great work", gaps: "", actions: "- \n- " });
  assert.equal(a.auto.strengths, false);
  assert.equal(a.auto.gaps, true);
  assert.equal(a.auto.actions, true);
  assert.equal(a.threshold, 70);
});

t("histogram puts 100% in the last bin and every student in exactly one bin", () => {
  const a = normalizeAssessment({ id: "x", max: 10, students: [0, 1, 5, 9, 10].map((s, i) => ({ name: `s${i}`, score: s })) });
  const an = analyze(a);
  assert.equal(an.bins.length, 10);
  assert.equal(an.bins.reduce((t, b) => t + b.count, 0), 5);
  assert.equal(an.bins[9].count, 2);
  assert.equal(an.bins[0].count, 1);
  assert.equal(an.bins[1].count, 1);
});

t("sample: item totals, skills, WIDA and language groups", () => {
  const a = sampleAssessment();
  assert.equal(a.max, 13);
  assert.equal(a.students.length, 24);
  for (const st of a.students) assert.equal(studentTotal(a, st), st.score);
  const an = analyze(a);
  assert.equal(an.count, 24);
  assert.equal(an.skills.length, 5);
  assert.equal(an.items.length, 11);
  assert.ok(an.wida.length === 6 && an.wida.every((g) => g.n >= 2));
  assert.ok(an.langs.some((g) => g.label === "Spanish"));
  const bandSizes = ["ex", "pr", "ap", "be"].map((k) => an.bands[k].length);
  assert.ok(bandSizes.every((n) => n >= 2), `bands should all be used: ${bandSizes}`);
  const wida1 = an.wida.find((g) => g.key === 1).avgPct;
  const wida6 = an.wida.find((g) => g.key === 6).avgPct;
  assert.ok(wida6 - wida1 > 30);
});

t("item analysis: percent of points, who missed, skill groups", () => {
  const a = normalizeAssessment({
    id: "x",
    max: 3,
    items: [{ key: "i1", label: "Q1", skill: "Main idea", max: 1 }, { key: "i2", label: "Q2", skill: "Main idea", max: 2 }],
    students: [
      { name: "A", items: { i1: 1, i2: 2 } },
      { name: "B", items: { i1: 0, i2: 0 } },
    ],
  });
  const an = analyze(a);
  assert.equal(an.items[0].pct, 50);
  assert.deepEqual(an.items[0].missedBy, ["B"]);
  assert.equal(an.items[1].pct, 50);
  assert.equal(an.skills[0].pct, 50);
  assert.deepEqual(an.skills[0].below, ["B"]);
});

t("protocol draft states numbers, names re-teach groups, and honours initials", () => {
  const a = sampleAssessment();
  const an = analyze(a);
  const d = draftProtocol(a, an);
  assert.match(d.strengths, /of 24 students/);
  assert.match(d.gaps, /Hardest items|scored under/);
  assert.match(d.patterns, /WIDA 1-2 averaged/);
  assert.match(d.reteachNotes, /Below, intensive re-teach: /);
  assert.match(d.actions, /^- /);
  const init = draftProtocol(a, an, { mode: "initials" });
  assert.ok(!/Mateo|Tuan/.test(init.reteachNotes));
  assert.equal(initials("Ava Ramirez"), "AR.");
  assert.equal(initials(""), "(unnamed)");
});

t("protocol draft is safe on an empty assessment", () => {
  const a = normalizeAssessment({ id: "x" });
  const d = draftProtocol(a, analyze(a));
  for (const v of Object.values(d)) assert.ok(typeof v === "string" && v.length > 0);
});

t("timeline orders by date and movement matches students by name", () => {
  const first = normalizeAssessment({ id: "1", name: "Pre", date: "2026-10-01", max: 10, students: [{ name: "Ava Ramirez", score: 4 }, { name: "Liam Chen", score: 9 }] });
  const second = normalizeAssessment({ id: "2", name: "Post", date: "2026-11-01", max: 10, students: [{ name: "Ramirez, Ava", score: 8 }, { name: "Liam Chen", score: 6 }, { name: "New Kid", score: 5 }] });
  assert.deepEqual(timeline([second, first]).map((r) => r.name), ["Pre", "Post"]);
  const m = movement(first, second);
  assert.equal(m.pairs.length, 2);
  assert.deepEqual(m.up.map((p) => p.name), ["Ramirez, Ava"]);
  assert.deepEqual(m.down.map((p) => p.name), ["Liam Chen"]);
  const draft = draftProtocol(second, analyze(second), { prev: timeline([first, second])[0] });
  assert.match(draft.strengths, /Compared with Pre/);
});

t("CSV: quoting, item columns, unscored students, initials", () => {
  const a = normalizeAssessment({
    id: "x", name: 'Quiz, "A"', max: 4,
    items: [{ key: "i1", label: "Q1", skill: "", max: 2 }, { key: "i2", label: "Q2", skill: "", max: 2 }],
    students: [{ name: "Chen, Liam", items: { i1: 2, i2: 1 }, wida: 3, lang: "Mandarin" }, { name: "Ava R", items: {} }],
  });
  const csv = toCsv(a, analyze(a));
  assert.match(csv, /"PLC Data Prep: Quiz, ""A"""/);
  assert.match(csv, /"Chen, Liam",3,Mandarin,3,4,75,Proficient,2,1/);
  assert.match(csv, /Ava R,,,,4,,unscored,,/);
  assert.match(toCsv(a, analyze(a), "initials"), /^CL\.,3/m);
});

t("summary text carries numbers and only the protocol sections that have text", () => {
  const a = sampleAssessment();
  a.strengths = "Strong on details.";
  a.gaps = "";
  a.actions = "- \n- ";
  const text = toSummaryText(a, analyze(a));
  assert.match(text, /24 students scored/);
  assert.match(text, /By WIDA level: 1:/);
  assert.match(text, /GLOWS\nStrong on details\./);
  assert.ok(!/GROWS|NEXT STEPS/.test(text));
});

console.log(`\n${passed} passed`);
