// /search/ filters (lp/assets/search-filters.js): URL round trip, untagged pages, which filter to relax, the link to the
// same search in the Practice Lab, and the page's own controls against the generated index.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { compileAliases, parseQuery, searchScore } from "../../lp/assets/search-core.js";
import {
  activeFilters,
  FILTERS,
  filterMatch,
  labSearchHref,
  missingTags,
  readFilters,
  relaxations,
  writeSearch,
} from "../../lp/assets/search-filters.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const index = JSON.parse(read("lp/assets/search-index.json"));
const aliases = compileAliases(JSON.parse(read("tools/lp/data/search-aliases.json")));
const none = Object.fromEntries(FILTERS.map(({ id }) => [id, ""]));

test("the query, every filter and the page's own ?lang= survive the URL; unknown values are dropped", () => {
  const allowed = { grades: ["grades-4-5"], skill: ["reading"], level: ["5"] };
  const params = new URLSearchParams("lang=es&q=old&grades=grades-4-5&skill=juggling&level=5");
  const filters = readFilters(params, allowed);
  assert.deepEqual(filters, { ...none, grades: "grades-4-5", level: "5" });
  const out = writeSearch(params, " cognates ", filters);
  assert.equal(out.toString(), "lang=es&q=cognates&grades=grades-4-5&level=5");
  assert.deepEqual(readFilters(out, allowed), filters);
  assert.equal(writeSearch(out, "", none).toString(), "lang=es");
});

test("a missing tag is neither a match nor a miss; a wrong tag rules a page out", () => {
  const f = { ...none, grades: "grades-6-8", skill: "reading" };
  assert.equal(filterMatch({ g: "grades-6-8", dom: "reading" }, f), "yes");
  assert.equal(filterMatch({ g: "grades-6-8" }, f), "untagged");
  assert.deepEqual(missingTags({ g: "grades-6-8" }, f), ["skill"]);
  assert.equal(filterMatch({ g: "grades-2-3" }, f), "no");
  assert.equal(filterMatch({ pl: ["1-2", "5"] }, { ...none, level: "5" }), "yes");
  assert.equal(filterMatch({ pl: [] }, { ...none, level: "5" }), "untagged");
});

test("Kindergarten–Grade 3 includes the Grades 2–3 pages; the two names for English Language Arts are one area", () => {
  assert.equal(
    filterMatch({ g: "grades-2-3" }, { ...none, grades: "kindergarten-grade-3" }),
    "yes",
  );
  assert.equal(
    filterMatch({ a: "Language Arts" }, { ...none, area: "English Language Arts" }),
    "yes",
  );
});

test("with no results, the filter whose removal helps most comes first, and useless ones are left out", () => {
  const entries = [
    { g: "grades-2-3", dom: "reading" },
    { g: "grades-2-3", dom: "reading" },
    { g: "grades-6-8", dom: "writing" },
  ];
  const f = { ...none, grades: "grades-6-8", skill: "reading" };
  assert.equal(
    entries.some((e) => filterMatch(e, f) === "yes"),
    false,
  );
  assert.deepEqual(relaxations(entries, f), [
    { id: "grades", count: 2 },
    { id: "skill", count: 1 },
  ]);
  assert.deepEqual(relaxations(entries, { ...f, level: "5" }), []);
  assert.deepEqual(activeFilters(f), ["grades", "skill"]);
});

test("the Practice Lab link carries words, grade group, skill and language, and guesses nothing else", () => {
  assert.equal(
    labSearchHref({
      q: "agua & sol",
      filters: { ...none, grades: "grades-4-5", skill: "listening", level: "5" },
      lang: "es",
    }),
    "/access-practice-lab/search?q=agua+%26+sol&grades=3-5&skill=Listening&lang=es",
  );
  assert.equal(
    labSearchHref({ filters: { ...none, grades: "kindergarten-grade-3" } }),
    "/access-practice-lab/search?all=1",
  );
});

test("everyday words find pages in both languages", () => {
  for (const q of [
    "help with homework",
    "spelling",
    "ortografía",
    "cuentos",
    "stories",
    "tercer grado",
    "third grade math",
    "kinder",
    "parent meeting",
    "reunión de padres",
    "hoja para imprimir",
    "verbos",
    "lesson plan",
    "plan de clase",
  ]) {
    const terms = parseQuery(q, aliases);
    assert.ok(
      index.some((e) => searchScore(e, terms) > 0),
      q,
    );
  }
});
