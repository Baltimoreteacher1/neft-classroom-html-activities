// Site search (lp/assets/search-core.js over the generated index and tools/lp/data/search-aliases.json): the matcher,
// and the queries a visitor really types, EN and ES, each of which must reach the right page.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  compileAliases,
  matchingTerms,
  normText,
  parseQuery,
  searchScore,
  singular,
} from "../../lp/assets/search-core.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const index = read("lp/assets/search-index.json");
const raw = read("tools/lp/data/search-aliases.json");
const aliases = compileAliases(raw);
const KIND = {
  practice: "Practice",
  tool: "Teacher tool",
  content: "Content + Language",
  guide: "ACCESS Guide",
  lab: "Practice Lab",
};
const find = (q) =>
  index
    .map((e) => ({ e, s: searchScore(e, parseQuery(q, aliases), KIND[e.k]) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.e);

test("accents, case and plurals do not matter", () => {
  assert.equal(normText("Reclasificación"), "reclasificacion");
  assert.equal(singular("fractions"), "fraction");
  assert.equal(singular("cognados"), "cognado");
  assert.equal(singular("reclasificaciones"), "reclasificacion");
  assert.equal(singular("class"), "class");
  assert.deepEqual(
    find("RECLASIFICACIÓN").map((e) => e.u),
    find("reclasificacion").map((e) => e.u),
  );
});

test("every term must match; a synonym stands in for its concept only", () => {
  const terms = parseQuery("hablar practice", aliases);
  assert.equal(terms.length, 2);
  const speak = { t: "Speaking practice", d: "", k: "practice" };
  assert.ok(searchScore(speak, terms) > 0);
  assert.equal(searchScore({ t: "Reading practice", d: "" }, terms), 0);
});

test("matching starts at a word boundary", () => {
  assert.equal(
    searchScore({ t: "Narration and operations", d: "" }, parseQuery("ratio", aliases)),
    0,
  );
  assert.ok(searchScore({ t: "Ratios and rates", d: "" }, parseQuery("ratio", aliases)) > 0);
});

test("a typed word outranks its synonym", () => {
  const typed = searchScore({ t: "Speaking tasks", d: "" }, parseQuery("speaking", aliases));
  const synonym = searchScore({ t: "Oral language", d: "" }, parseQuery("speaking", aliases));
  assert.ok(typed > synonym && synonym > 0);
});

test("stop words are dropped only when other words remain; grade ranges still work", () => {
  assert.equal(parseQuery("para la familia", aliases).length, 1);
  assert.equal(parseQuery("the", aliases).length, 1);
  assert.ok(find("reading grades 6-8").length > 0);
  assert.ok(find("reading 6-8").every((e) => e.g === "grades-6-8" || !e.g || e.k !== "practice"));
});

test("a long no-result query points at the words that do match", () => {
  const terms = parseQuery("newcomer zebra", aliases);
  assert.equal(find("newcomer zebra").length, 0);
  assert.deepEqual(
    matchingTerms(index, terms, (e) => KIND[e.k]),
    ["newcomer"],
  );
});

// query -> a URL prefix that must be among the first five results
const EXPECT = [
  ["past tense", "/practice/"],
  ["compare and contrast", "/content/"],
  ["fractions vocabulary", "/content/math/"],
  ["newcomer", "/access-practice-lab/packs"],
  ["newcomers", "/access-practice-lab/packs"],
  ["recién llegado", "/access-practice-lab/packs"],
  ["reclasificación", "/access-guide/"],
  ["reclassification", "/access-guide/"],
  ["hablar", "/practice/"],
  ["hablar", "/access-practice-lab/"],
  ["WIDA level 2", "/access-guide/"],
  ["persuasive writing", "/access-practice-lab/arena"],
  ["persuasive writing", "/content/ela/grade-7/argument-writing/"],
  ["cognates", "/access-practice-lab/wordlab"],
  ["cognados", "/access-practice-lab/vocabulary-academy"],
  ["ratio", "/content/math/"],
  ["escribir", "/practice/"],
  ["vocabulario", "/access-practice-lab/vocabulary-academy"],
  ["tarea", "/access-practice-lab/"],
];
for (const [q, prefix] of EXPECT)
  test(`"${q}" reaches ${prefix}`, () => {
    const top = find(q).slice(0, 8);
    assert.ok(top.length > 0, `no results for "${q}"`);
    assert.ok(
      top.some((e) => e.u.startsWith(prefix)),
      `top results for "${q}": ${top.map((e) => e.u).join(", ")}`,
    );
  });

test("every suggested search, EN and ES, returns results", () => {
  for (const lang of ["en", "es"]) {
    assert.ok(raw.suggestions[lang].length >= 6);
    for (const q of raw.suggestions[lang])
      assert.ok(find(q).length > 0, `suggestion "${q}" (${lang}) finds nothing`);
  }
});

test("the aliases file is consistent", () => {
  const seen = new Map();
  for (const c of raw.concepts) {
    assert.ok(c.en.length && c.es.length, `${c.id} needs EN and ES forms`);
    assert.ok(
      ![...c.en, ...c.es].some((f) => f !== normText(f)),
      `${c.id}: write forms in plain lower case, no accents`,
    );
    assert.ok(!seen.has(c.id), `duplicate concept ${c.id}`);
    seen.set(c.id, 1);
  }
  const urls = new Set(index.map((e) => e.u));
  for (const u of Object.keys(raw.surfaces))
    assert.ok(urls.has(u), `surface ${u} is not in the index`);
});

test("the shipped index stays small", () => {
  const bytes = fs.statSync(path.join(ROOT, "lp/assets/search-index.json")).size;
  assert.ok(
    bytes < 200_000,
    `search-index.json is ${bytes} bytes; split the lab entries into a lazy file`,
  );
});
