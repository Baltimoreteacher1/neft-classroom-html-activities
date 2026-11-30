// Kindergarten (grade 0) in the Math Literacy Studio: grade parsing, read-aloud problem rules, the K pictures and tools, Word Lab,
// search, and that every K skill is authored and linked to its Fluency Lab source.
// Run: node --test tools/mls-kindergarten.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lab = (p) => pathToFileURL(path.join(ROOT, "access-practice-lab/src/mls", p)).href;
const C = path.join(ROOT, "access-practice-lab/content/mls");
const inv = JSON.parse(fs.readFileSync(path.join(C, "inventory.json"), "utf8"));
const K = inv.skills.filter((s) => s.grade === 0);
const { GRADES, gradeLabel, gradeShort, parseGrade, gradeOfId } = await import(lab("grades.js"));
const { generate } = await import(lab("families.js"));
const { renderVisual } = await import(lab("visuals.js"));
const { MANIPS, manipFor } = await import(lab("manips.js"));
const { getWordProblems } = await import(lab("wordlab.js"));
const { parseQuery, searchSkills } = await import(lab("search.js"));
const { fluencyForSkill, fluencyForGrade } = await import(lab("fluency-map.js"));
const { mergeSkill } = await import(lab("merge.js"));

test("grade 0 is Kindergarten, and 'no grade' is null, never 0", () => {
  assert.deepEqual(GRADES, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(gradeLabel(0), "Kindergarten");
  assert.equal(gradeLabel(4), "Grade 4");
  assert.equal(gradeShort(0), "K");
  assert.equal(parseGrade("0"), 0);
  assert.equal(parseGrade("K"), 0);
  assert.equal(parseGrade(""), null);
  assert.equal(parseGrade(null), null);
  assert.equal(parseGrade("9"), null);
  assert.equal(parseGrade("3"), 3);
  assert.equal(gradeOfId("g0.count"), 0);
  assert.equal(gradeOfId("x.count"), null);
});

test("the inventory has ten Kindergarten skills with valid ids, real families and informational codes", () => {
  assert.equal(K.length, 10);
  for (const s of K) {
    assert.match(s.id, /^g0\.[a-z]+$/, "ids must survive the g0-name URL form");
    assert.ok(s.standards.codes.length, s.id);
    for (const c of s.standards.codes)
      assert.match(c, /^(K\.(CC|OA|NBT|MD|G)\.[A-C]\.\d|MP\.7)$/, `${s.id} ${c}`);
  }
  assert.deepEqual(K.find((s) => s.id === "g0.patterns").standards.codes, ["MP.7"]);
  assert.match(
    K.find((s) => s.id === "g0.patterns").standards.note,
    /not a Kindergarten content standard/,
  );
});

test("K problems are read-aloud: short plain stems, nothing timed, and the plain ask is one short question", () => {
  for (const s of K)
    for (const level of [1, 2, 3])
      for (let i = 0; i < 20; i++) {
        const p = generate(s.family, s.params, { seed: `t${i}`, level, ctx: "garden" });
        const plain = `${p.stem.plain} ${p.ask.plain}`;
        for (const sentence of plain.split(/(?<=[.?!])\s+/).filter(Boolean))
          assert.ok(
            sentence.split(/\s+/).length <= 12,
            `${s.id} L${level}: long plain sentence "${sentence}"`,
          );
        assert.doesNotMatch(JSON.stringify(p), /\b(timer|seconds|fast|quick|race)\b/i, s.id);
      }
});

test("joining and separating stories share their question words (no cue-word stems)", () => {
  const asks = { join: new Set(), separate: new Set() };
  for (let i = 0; i < 200; i++) {
    const p = generate("kaddsub", { max: 10 }, { seed: i, level: 2, ctx: "kitchen" });
    if (asks[p.spec.kind])
      asks[p.spec.kind].add(p.ask.plain.replace(/^How many \w+ /, "How many X "));
    assert.doesNotMatch(p.ask.standard, /\b(in all|left|altogether)\b/, p.ask.standard);
  }
  assert.ok(
    [...asks.join].some((a) => asks.separate.has(a)),
    "the same question appears for both operations",
  );
  for (let i = 0; i < 100; i++) {
    const p = generate("kaddsub", { max: 10 }, { seed: i, level: 1, ctx: "garden" });
    if (p.spec.kind !== "apart")
      assert.ok(
        Math.max(p.spec.a, p.spec.b, Number(p.answer.value)) <= 5,
        "level 1 stays within 5",
      );
  }
});

test("position problems never offer 'beside' and 'next to' together, and front/behind only where a picture can show it", () => {
  for (let i = 0; i < 300; i++) {
    const p = generate("kposition", {}, { seed: i, level: 3 });
    const offered = [p.answer.text, ...p.distractors.map((d) => d.text)];
    assert.ok(!(offered.includes("beside") && offered.includes("next to")), offered.join("/"));
    for (const it of p.spec.items)
      if (it.where === "behind" || it.where === "in front of")
        assert.ok(["box", "tree", "house"].includes(p.spec.ref));
    assert.doesNotThrow(() => renderVisual(p.visual));
  }
});

test("the K picture kinds render with alt text and a spoken summary, and refuse bad specs", () => {
  const good = [
    { kind: "pictures", rows: [{ items: ["circle", "square", "?"] }], summary: "order" },
    { kind: "position", ref: "house", items: [{ obj: "car", where: "in front of" }] },
    {
      kind: "attribute",
      attr: "weight",
      items: [
        { label: "rock", size: 3 },
        { label: "leaf", size: 1 },
      ],
    },
    { kind: "solid", name: "cone" },
    { kind: "shape", name: "square", rot: 45 },
  ];
  for (const v of good) {
    const r = renderVisual(v);
    assert.match(r.svg, /^<svg[^>]+role="img"/);
    assert.ok(r.alt && r.summary, v.kind);
    assert.doesNotMatch(r.svg, /purple|violet/i);
  }
  assert.match(renderVisual(good[0]).summary, /question mark/);
  assert.match(renderVisual(good[2]).summary, /rock is heavier than the leaf/);
  assert.match(renderVisual(good[4]).summary, /turned/);
  assert.throws(() =>
    renderVisual({ kind: "position", ref: "table", items: [{ obj: "cat", where: "behind" }] }),
  );
  assert.throws(() => renderVisual({ kind: "pictures", rows: [{ items: ["moon"] }] }));
});

test("every K skill has a manipulative; the K tools work with selects only and say what they show", () => {
  for (const s of K) assert.ok(MANIPS[manipFor({ familyId: s.family })], s.id);
  for (const id of ["positionboard", "patternbuilder"]) assert.equal(MANIPS[id].band, "K");
});

test("Word Lab has K problems in English and Spanish with small numbers", () => {
  for (const s of K) {
    const set = getWordProblems(s.id, 5, 4);
    assert.equal(set.length, 4, s.id);
    for (const p of set) {
      assert.ok(p.textEs && p.textEs !== p.text, s.id);
      const nums = (p.text.match(/\d+/g) || []).map(Number);
      assert.ok(
        nums.every((n) => n <= 20),
        `${s.id}: ${p.text}`,
      );
    }
  }
  assert.equal(getWordProblems("g0-count", 1, 1).length, 1, "the dashed path form resolves");
});

test("search understands Kindergarten and filters to grade 0", () => {
  assert.equal(parseQuery("kindergarten shapes").grade, 0);
  assert.equal(parseQuery("shapes").grade, null);
  const idx = JSON.parse(fs.readFileSync(path.join(C, "index.json"), "utf8")).skills;
  const hits = searchSkills(idx, "kindergarten shapes");
  assert.ok(hits.length && hits.every((s) => s.grade === 0), hits.map((s) => s.id).join(","));
  assert.ok(
    searchSkills(idx, "shapes").some((s) => s.grade !== 0),
    "no grade means every grade",
  );
});

test("every K skill is authored, and the K Fluency Lab sources are linked to Studio skills", () => {
  const g0 = JSON.parse(fs.readFileSync(path.join(C, "skills/g0.json"), "utf8"));
  assert.equal(g0.grade, 0);
  assert.deepEqual(
    g0.skills.map((s) => s.id),
    K.map((s) => s.id),
  );
  for (const s of K) {
    const sk = mergeSkill(
      s,
      g0.skills.find((x) => x.id === s.id),
    );
    assert.match(sk.studentObjective, /^I can /);
  }
  for (const id of ["g0.count", "g0.compare", "g0.addsub", "g0.partners", "g0.patterns"])
    assert.ok(fluencyForSkill(id).length, id);
  assert.equal(
    fluencyForGrade(0, { unmatchedOnly: true }).length,
    0,
    "every K source has a Studio desk",
  );
});
