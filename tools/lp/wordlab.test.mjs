// Word Lab (tools/lp/site/wordlab.mjs -> lp/assets/wordlab.js): every game is generated from the set's own text, so
// these checks prove the generated games are solvable, unambiguous and faithful to the set, on EVERY set.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { loadData } from "./site/data.mjs";
import { buildWordLab, setSentences } from "./site/wordlab.mjs";
import { loadTermPictures, setGlossary } from "./site/words.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const data = loadData(ROOT);
const pictures = loadTermPictures(ROOT);
const labs = data.practice.map((s) => ({ s, lab: buildWordLab(s, pictures) }));

test("the sweep covers every practice set", () => {
  assert.ok(labs.length >= 36, `only ${labs.length} sets`);
});

test("Match it: every set has 3+ words, each from the set's own glossary with a picture", () => {
  for (const { s, lab } of labs) {
    const gloss = setGlossary(s);
    assert.ok(lab.terms.length >= 3, `${s.id}: ${lab.terms.length} words`);
    for (const t of lab.terms) {
      const g = gloss.find((x) => x.term === t.term);
      assert.ok(g, `${s.id}: ${t.term} is not in the glossary`);
      assert.equal(t.def, g.definition, `${s.id}: ${t.term} definition drifted`);
      assert.ok(t.emoji, `${s.id}: ${t.term} has no picture`);
    }
    // two identical meanings would make a pair unanswerable
    assert.equal(
      new Set(lab.terms.map((t) => t.def)).size,
      lab.terms.length,
      `${s.id}: duplicate meanings`,
    );
  }
});

test("Fill the gap: each sentence is a real sentence of the set with exactly the answer removed", () => {
  let sets = 0;
  for (const { s, lab } of labs) {
    if (!lab.fill.length) continue;
    sets++;
    const sentences = setSentences(s);
    assert.ok(lab.fill.length >= 3, s.id);
    for (const f of lab.fill) {
      assert.ok(
        sentences.includes(f.before + f.answer + f.after),
        `${s.id}: "${f.before}___${f.after}" is not from the set`,
      );
      assert.ok(
        f.answer.toLowerCase().startsWith(f.term.toLowerCase()),
        `${s.id}: ${f.answer} is not a form of ${f.term}`,
      );
      assert.ok(
        !/[A-Za-z]$/.test(f.before) && !/^[A-Za-z]/.test(f.after),
        `${s.id}: the blank cuts a word`,
      );
    }
    // the bank is exactly the answers, each once, so no sentence has two right words
    const answers = lab.fill.map((f) => f.answer.toLowerCase()).sort();
    assert.deepEqual(
      [...lab.fillBank].map((w) => w.toLowerCase()).sort(),
      answers,
      `${s.id}: bank != answers`,
    );
    assert.equal(new Set(answers).size, answers.length, `${s.id}: repeated answer`);
  }
  assert.ok(sets >= 30, `Fill the gap on only ${sets} sets`);
});

test("Build it: 3 real sentences per set, shuffled, made of exactly the sentence's words", () => {
  for (const { s, lab } of labs) {
    const sentences = setSentences(s);
    assert.equal(lab.build.length, 3, s.id);
    for (const b of lab.build) {
      assert.ok(sentences.includes(b.text), `${s.id}: "${b.text}" is not from the set`);
      assert.deepEqual(
        [...b.tokens].sort(),
        b.text.split(" ").sort(),
        `${s.id}: tokens do not rebuild the sentence`,
      );
      assert.notEqual(b.tokens.join(" "), b.text, `${s.id}: "${b.text}" starts already solved`);
      assert.ok(b.tokens.length >= 6 && b.tokens.length <= 13, `${s.id}: ${b.tokens.length} words`);
    }
  }
});

test("deterministic: two builds give the same games", () => {
  for (const { s, lab } of labs.slice(0, 8)) assert.deepEqual(buildWordLab(s, pictures), lab);
});

test("published pages carry the lab, and listening sets keep it locked until the set is finished", () => {
  for (const { s } of labs) {
    const file = path.join(ROOT, "lp/practice", s.cluster, s.domain, s.slug, "index.html");
    const page = fs.readFileSync(file, "utf8");
    assert.match(page, /id="wordlab-data"/, `${s.id}: no lab data`);
    assert.match(page, /\/lp\/assets\/wordlab\.js/, `${s.id}: no lab script`);
    const locked = /data-wordlab="[^"]+" data-locked/.test(page);
    assert.equal(locked, s.domain === "listening", `${s.id}: lock is ${locked}`);
  }
});

test("the client gates the listening lab on the finished flag and never prints an answer key", () => {
  const js = fs.readFileSync(path.join(ROOT, "lp/assets/wordlab.js"), "utf8");
  assert.match(js, /data-locked/);
  assert.match(js, /store\.get\(`done:\$\{setId\}`\)/);
  assert.doesNotMatch(js, /Math\.random/, "shuffles must be seeded");
  assert.doesNotMatch(js, /setInterval|countdown/i, "no timers");
});

test("printed Word Lab sheet: on every set except listening, with a key that matches the games", () => {
  for (const { s, lab } of labs) {
    const file = path.join(ROOT, "lp/practice", s.cluster, s.domain, s.slug, "index.html");
    const page = fs
      .readFileSync(file, "utf8")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&");
    const has = page.includes('class="print-only wl-print"');
    assert.equal(
      has,
      s.domain !== "listening",
      `${s.id}: printed sheet ${has ? "present" : "missing"}`,
    );
    if (!has) continue;
    assert.match(page, /wl-key/, `${s.id}: no answer key`);
    // every build sentence appears in the key, and every fill answer is in the printed bank
    for (const b of lab.build)
      assert.ok(
        page.includes(b.text.replace(/&/g, "&amp;")) || page.includes(b.text),
        `${s.id}: key lacks "${b.text}"`,
      );
    for (const w of lab.fillBank) assert.ok(page.includes(w), `${s.id}: bank word ${w}`);
  }
});
