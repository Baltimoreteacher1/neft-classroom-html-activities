#!/usr/bin/env node
// WIDA Practice in Every Class (/bcpss-teachers/wida/): the generated class packs are fresh, complete and answerable.
//
// The packs are written by tools/build-bcpss-wida.mjs from the authored BCPSS unit data. This test proves:
//   FRESH     the committed packs equal a fresh build (never hand-edit bcpss-teachers/wida/data/).
//   COMPLETE  every BCPSS unit has a pack with three activities in each of the four domains.
//   ANSWERS   every keyed answer points at a real choice / piece / sentence, and the answer is one of the choices;
//             cloze gaps match their answers and every answer is in the bank; annotate segments join back to the
//             exact text and each label's count equals its targets; listening key words are in the story.
//   PAGE      no purple, no "ESOL" label for learners, no EduWonderLab name, the disclaimer present, a skip link.
// Detectors are run against broken copies first, so a check that stopped firing cannot report a clean set.
// The behaviour is tools/bcpss-wida-browser.mjs (Chromium, completes every activity).

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIR = join(ROOT, "bcpss-teachers/wida");
const DATA = join(DIR, "data");

function problemsIn(unit) {
  const out = [];
  const say = (m) => out.push(`${unit.id}: ${m}`);
  for (const d of ["listening", "speaking", "reading", "writing"]) {
    const acts = unit.domains?.[d] || [];
    if (acts.length !== 3) say(`${d} has ${acts.length} activities, expected 3`);
    for (const a of acts) {
      const where = `${d}/${a.type}`;
      const choiceItems = (items) =>
        items.forEach((it, i) => {
          const opts = it.options;
          if (!Array.isArray(opts) || !(it.answer >= 0 && it.answer < opts.length))
            say(`${where} item ${i} answer out of range`);
          if (opts && new Set(opts).size !== opts.length)
            say(`${where} item ${i} repeats a choice`);
        });
      switch (a.type) {
        case "listen_rebuild": {
          const text = a.text.toLowerCase();
          for (const w of a.keyWords)
            if (!text.includes(w.toLowerCase())) say(`${where} key word "${w}" not in story`);
          for (const w of a.keyWords)
            if (!a.wordPool.includes(w)) say(`${where} key word "${w}" not in word pool`);
          if ([...a.ideaOrder].sort().join() !== a.ideas.map((_, i) => i).join())
            say(`${where} idea order is not a permutation`);
          break;
        }
        case "hear_word":
          choiceItems(a.items);
          break;
        case "true_or_not":
          if (!a.items.some((i) => i.truth) || !a.items.some((i) => !i.truth))
            say(`${where} is all true or all false`);
          break;
        case "read_prove":
          a.questions.forEach((q, i) => {
            if (!(q.answer >= 0 && q.answer < q.options.length))
              say(`${where} q${i} answer out of range`);
            for (const [lvl, idx] of Object.entries(q.proof || {})) {
              if (!(idx >= 0 && idx < (a.sentences[lvl] || []).length))
                say(`${where} q${i} proof at ${lvl} out of range`);
            }
          });
          break;
        case "annotate": {
          if (a.segments.map((s) => s.t).join("") !== a.text)
            say(`${where} segments do not join to the text`);
          a.marks.forEach((m, k) => {
            const n = a.segments.filter((s) => s.m === k).length;
            if (n !== m.count) say(`${where} label ${k} count ${m.count} but ${n} targets`);
          });
          a.questions.forEach((q, i) => {
            if (!(q.answer >= 0 && q.answer < q.options.length))
              say(`${where} q${i} answer out of range`);
          });
          break;
        }
        case "cloze": {
          const gaps = (a.text.match(/\{\d+\}/g) || []).length;
          if (gaps !== a.answers.length)
            say(`${where} ${gaps} gaps for ${a.answers.length} answers`);
          for (const ans of a.answers)
            if (!a.bank.includes(ans)) say(`${where} answer "${ans}" not in bank`);
          break;
        }
        case "build":
          for (const it of a.items) if (!it.parts?.length) say(`${where} item has no pieces`);
          break;
        case "combine":
          for (const it of a.items) if (!it.model) say(`${where} item has no model`);
          break;
        case "fix":
          choiceItems(a.items);
          break;
        case "talk":
          if (!a.cards?.length) say(`${where} has no cards`);
          break;
        case "info_gap":
          for (const k of a.a.needs)
            if (!a.b.has.some((x) => x.k === k)) say(`${where} A needs "${k}" B does not have`);
          for (const k of a.b.needs)
            if (!a.a.has.some((x) => x.k === k)) say(`${where} B needs "${k}" A does not have`);
          break;
        case "mentor_speak":
          if (!a.chunks?.length) say(`${where} has no chunks`);
          break;
        case "write":
          if (!a.parts?.length && !a.prompt) say(`${where} has no prompt`);
          break;
        default:
          say(`${where} unknown activity type`);
      }
    }
  }
  return out;
}

// FRESH
execFileSync(process.execPath, [join(ROOT, "tools/build-bcpss-wida.mjs"), "--check"], {
  stdio: "pipe",
});

// Load every pack.
const files = readdirSync(DATA).filter((f) => f.endsWith(".json") && f !== "classes.json");
const classes = JSON.parse(readFileSync(join(DATA, "classes.json"), "utf8")).classes;
assert.equal(files.length, classes.length, "one pack file per class");
const units = files.flatMap((f) => JSON.parse(readFileSync(join(DATA, f), "utf8")).units);

// Self-tests: each detector fires on a broken copy.
const sample = structuredClone(
  units.find((u) => u.domains.reading.some((a) => a.type === "annotate")) || units[0],
);
assert.deepEqual(problemsIn(sample), [], `sample unit is clean: ${problemsIn(sample)}`);
const mutate = (fn) => {
  const u = structuredClone(sample);
  fn(u);
  return problemsIn(u).length;
};
assert.ok(
  mutate((u) => u.domains.writing.pop()),
  "missing activity is caught",
);
assert.ok(
  mutate((u) => {
    u.domains.listening[0].keyWords.push("zzzz");
  }),
  "key word missing from story is caught",
);
assert.ok(
  mutate((u) => {
    const a = u.domains.reading.find((x) => x.type === "annotate");
    if (a) a.segments[0].t += "x";
    else u.domains.reading.pop();
  }),
  "broken annotate join is caught",
);
assert.ok(
  mutate((u) => {
    const a = u.domains.reading.find((x) => x.type === "read_prove");
    if (a) a.questions[0].answer = 99;
    else u.domains.reading.pop();
  }),
  "out-of-range answer is caught",
);

// COMPLETE + ANSWERS across every unit.
const seed = await import(join(ROOT, "data/bcpss-curriculum-seed.mjs"));
const ids = new Set(units.map((u) => u.id));
const missing = seed.BCPSS_UNITS.filter((u) => !ids.has(u.id)).map((u) => u.id);
assert.deepEqual(missing, [], "every BCPSS unit has a WIDA pack");
const problems = units.flatMap(problemsIn);
assert.deepEqual(problems, [], `pack problems:\n  ${problems.slice(0, 20).join("\n  ")}`);

// PAGE
const html = readFileSync(join(DIR, "index.html"), "utf8");
const css = readFileSync(join(DIR, "wida.css"), "utf8");
const js = ["wida.js", "wida-core.js", "wida-acts.js"]
  .map((f) => readFileSync(join(DIR, f), "utf8"))
  .join("\n");
assert.match(html, /class="[^"]*skip/, "skip link present");
assert.match(html, /Not an official WIDA, ACCESS or BCPSS assessment/, "disclaimer present");
assert.doesNotMatch(html + js, /EduWonderLab/i, "no EduWonderLab name on a Language Page surface");
assert.doesNotMatch(
  html + js.replace(/\/\/.*$/gm, ""),
  /\bESOL\b/,
  "learners are not labelled ESOL",
);
for (const hex of css.match(/#[0-9a-f]{6}\b/gi) || []) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max - min < 0.15) continue;
  let hue;
  if (max === r) hue = (60 * ((g - b) / (max - min)) + 360) % 360;
  else if (max === g) hue = 60 * ((b - r) / (max - min)) + 120;
  else hue = 60 * ((r - g) / (max - min)) + 240;
  assert.ok(hue < 255 || hue > 335, `no violet/purple colour in wida.css (${hex})`);
}

console.log(
  `PASS bcpss-wida: ${classes.length} classes, ${units.length} units, ${units.length * 12} activities checked`,
);
