// Extraction, language map, matching and re-import on the synthetic fixtures.
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import {
  buildMap,
  coverage,
  findLesson,
  lessonsOf,
  move,
} from "../../../lp/assets/strategies/curriculum/build-map.js";
import {
  cleanLink,
  extractUnits,
  makeCurriculum,
  redact,
  sourceRecord,
} from "../../../lp/assets/strategies/curriculum/extract.js";
import {
  editFact,
  gradeNumber,
  standardCodes,
  subjectId,
  value,
} from "../../../lp/assets/strategies/curriculum/facts.js";
import {
  editMap,
  languageObjective,
  mapLesson,
} from "../../../lp/assets/strategies/curriculum/language.js";
import { makeMatcher, searchCatalog } from "../../../lp/assets/strategies/curriculum/match.js";
import { parseBytes } from "../../../lp/assets/strategies/curriculum/parse-bytes.js";
import { readSource, readText } from "../../../lp/assets/strategies/curriculum/read-source.js";
import {
  applyUpdate,
  changedLessons,
  diffCurriculum,
} from "../../../lp/assets/strategies/curriculum/reimport.js";
import { OBJECTIVE, SCOPE, TITLE } from "./ratio-lesson.mjs";
import { pdfjs } from "./vendor.mjs";

const DIR = new URL("./fixtures/", import.meta.url);
const read = (f) => readSource(new File([fs.readFileSync(new URL(f, DIR))], f));
const catalog = JSON.parse(fs.readFileSync(new URL("catalog.json", DIR), "utf8"));
const rank = makeMatcher(catalog);
const NOW = "2026-01-05T12:00:00.000Z";
const load = async (f) => {
  const s = await read(f);
  return makeCurriculum(extractUnits(s), s, { now: NOW });
};
const scope = await load("grade6-scope.csv");
const revised = await load("grade6-scope-revised.csv");
const revisedSource = { id: "s-new", name: "grade6-scope-revised.csv", kind: "csv", imported: NOW };
const named = (c, re) => lessonsOf(c).find((x) => re.test(value(x.lesson, "title"))).lesson;
const mapped = (c) => {
  for (const { lesson } of lessonsOf(c)) lesson.map = mapLesson(lesson, rank);
  return c;
};

test("a scope and sequence becomes units and lessons with a pointer on every fact", () => {
  assert.deepEqual(
    scope.units.map((u) => [u.title, u.lessons.length]),
    [
      ["Unit 1: Ratios and Rates", 4],
      ["Unit 2: Dividing Fractions", 2],
      ["Unit 3: Expressions and Equations", 2],
    ],
  );
  assert.equal(scope.grade, "6");
  const ratio = named(scope, /Equivalent ratios/);
  assert.equal(value(ratio, "objective"), OBJECTIVE);
  assert.equal(value(ratio, "standards"), "6.RP.A.3a");
  assert.deepEqual(ratio.facts.objective.src, {
    sourceId: scope.sources[0].id,
    kind: "row",
    at: 3,
    part: 1,
    quote: OBJECTIVE,
  });
  assert.equal(
    value(findLesson(scope, ratio.id).next, "title"),
    "Lesson 3: Compare ratios using tables",
  );
  const ids = lessonsOf(scope).map((x) => x.lesson.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => /^l-[a-z0-9]+$/.test(id)));
  assert.equal(lessonsOf(scope).length, SCOPE.length - 1);
});

test("elementary workbook: carried units, context grade marked low, blanks flagged and left blank", async () => {
  const c = await load("grade2-scope.xlsx");
  assert.deepEqual(
    c.units.map((u) => u.lessons.length),
    [3, 3],
  );
  const habitat = named(c, /habitat/);
  assert.equal(value(habitat, "objective"), "");
  assert.deepEqual(habitat.facts.objective.flags, ["missing"]);
  assert.equal(value(habitat, "standards"), "");
  assert.equal(value(habitat, "grade"), "2");
  assert.deepEqual(habitat.facts.grade.flags, ["low"]);
  assert.deepEqual(named(c, /Juggling/).facts.subject.flags, ["ambiguous"]);
});

test("middle school course: grade and subject from the course name, a repeated lesson marked", async () => {
  const c = await load("grade7-science.csv");
  const all = lessonsOf(c).map((x) => x.lesson);
  assert.ok(all.every((l) => value(l, "grade") === "7" && value(l, "subject") === "science"));
  assert.deepEqual(
    all.map((l) => l.facts.title.flags),
    [[], [], ["duplicate"], [], []],
  );
  assert.equal(all[2].id, `${all[1].id}-2`);
});

test("one lesson as a deck, a document or a PDF: title, objective and language objective", async () => {
  const files = [
    await read("ratio-deck.pptx"),
    await read("ratio-lesson.docx"),
    await parseBytes(new Uint8Array(fs.readFileSync(new URL("ratio-lesson.pdf", DIR))), "a.pdf", {
      pdfjs: pdfjs(),
    }),
  ];
  for (const s of files) {
    const { units } = extractUnits(s);
    assert.equal(units.length, 1, s.kind);
    const [l] = units[0].lessons;
    assert.equal(value(l, "title"), TITLE);
    assert.equal(value(l, "objective"), OBJECTIVE);
    assert.equal(value(l, "grade"), "6");
    assert.equal(value(l, "subject"), "math");
    assert.match(value(l, "language"), /^I can explain how I know two ratios/);
    assert.equal(value(l, "standards"), "");
  }
});

test("pasted text with several lessons, and a table without known headers", () => {
  const s = readText(
    "Unit 1: Maps\nLesson 1: Read a map\nObjective: Use a key to read a map\nGrade: 4\nLesson 2: Draw a map\nObjective:\nDraw a map of the school",
  );
  const { units } = extractUnits(s);
  assert.deepEqual(
    units[0].lessons.map((l) => [value(l, "title"), value(l, "objective"), value(l, "grade")]),
    [
      ["Lesson 1: Read a map", "Use a key to read a map", "4"],
      ["Lesson 2: Draw a map", "Draw a map of the school", ""],
    ],
  );
  const t = { ...readText("A\tB\nSeeds\tName three seeds"), kind: "csv" };
  const before = extractUnits(t);
  assert.equal(before.units.length, 0);
  assert.equal(before.tables[0].known, false);
  const after = extractUnits(t, { columns: { "1.0": ["title", "objective"] } });
  assert.equal(after.units[0].lessons.length, 2);
});

test("small readers: grades, subjects, standards, links, redaction", () => {
  assert.deepEqual(
    ["6", "Grade 6", "6th grade", "K", "Kindergarten", "3-5", "13", "six"].map(gradeNumber),
    [6, 6, 6, 0, 0, null, null, null],
  );
  assert.deepEqual(
    ["Math", "Ciencias", "Ciencias sociales", "ELA / Social Studies", "Music"].map(subjectId),
    ["math", "science", "social-studies", "", ""],
  );
  assert.deepEqual(standardCodes("See 6.RP.A.3a, MS-PS1-4, RL.2.2 and page 6.2"), [
    "6.RP.A.3a",
    "MS-PS1-4",
    "RL.2.2",
  ]);
  assert.equal(cleanLink(" https://example.org/a "), "https://example.org/a");
  for (const bad of [
    "javascript:alert(1)",
    "https://me:pw@example.org/",
    "file:///etc/passwd",
    "x",
  ])
    assert.equal(cleanLink(bad), "");
  const s = redact(readText("Student: Marcus Bell reads"), "Marcus Bell");
  assert.equal(s.parts[0].text[0], "Student: [removed] reads");
});

test("language objectives follow the lesson's own target and leave a blank blank", () => {
  assert.equal(
    languageObjective({
      objective: OBJECTIVE,
      klu: "Explain",
      domain: "Speaking",
      vocabulary: ["ratio", "equivalent"],
    }),
    "Speak to explain how to use ratio tables and double number lines to find equivalent ratios, using the words ratio and equivalent.",
  );
  assert.equal(
    languageObjective({
      objective: "Students will retell a fable.",
      klu: "Narrate",
      domain: "Writing",
    }),
    "Write to retell a fable.",
  );
  assert.equal(languageObjective({ objective: "", klu: "Explain", domain: "Speaking" }), "");
});

test("matching: grade is a limit, reasons are named, and no shared topic is a gap", async () => {
  const c = mapped(structuredClone(scope));
  const ratio = named(c, /Equivalent ratios/);
  assert.deepEqual(ratio.map.match, { id: "set:ratio-talk", by: "suggested" });
  const ranked = rank(ratio);
  assert.ok(ranked.every((r) => r.row.g[0] <= 6 && r.row.g[1] >= 6));
  assert.ok(ranked[0].why.subject && ranked[0].why.words.includes("ratio"));
  assert.deepEqual(ranked.find((r) => r.row.id === "set:compare-ratios").unknown, [
    "level",
    "review",
  ]);
  const k2 = mapped(await load("grade2-scope.xlsx"));
  assert.equal(named(k2, /Juggling/).map.match.id, "");
  assert.equal(named(k2, /seeds/).map.match.id, "early:seeds");
  const noGrade = structuredClone(ratio);
  noGrade.facts.grade.v = "";
  assert.deepEqual(rank(noGrade), []);
  assert.deepEqual(
    searchCatalog(catalog, "ratio", { grade: 6 }).map((r) => r.id),
    ["set:ratio-talk", "set:compare-ratios"],
  );
});

test("a changed field is kept when the rest of the row is made again", () => {
  const c = mapped(structuredClone(scope));
  const l = named(c, /Equivalent ratios/);
  editMap(l, "lang", "My own objective", rank);
  editMap(l, "domain", "Writing", rank);
  assert.equal(l.map.lang, "My own objective");
  assert.match(l.map.evidence, /writes one or two sentences/);
  editMap(l, "match", { id: "", by: "teacher" }, rank);
  editMap(l, "klu", "Argue", rank);
  assert.deepEqual(l.map.match, { id: "", by: "teacher" });
});

test("building: one failure does not stop the rest, stopping keeps what is done, starting again continues", async () => {
  const c = structuredClone(scope);
  const save = (id, map) => {
    findLesson(c, id).lesson.map = map;
  };
  const units = c.units.map((u) => u.id);
  const bad = c.units[0].lessons[1].id;
  const ac = new AbortController();
  let n = 0;
  const first = await buildMap(c, units, {
    rank,
    save: (id, m) => {
      if (id === bad) throw new Error("broke");
      save(id, m);
      if (++n === 3) ac.abort();
    },
    signal: ac.signal,
  });
  assert.deepEqual([first.done, first.failed.length, first.stopped], [3, 1, true]);
  const second = await buildMap(c, units, { rank, save });
  assert.deepEqual([second.done, second.skipped, second.stopped], [5, 3, false]);
  const cov = coverage(c);
  assert.deepEqual(
    cov.map((x) => x.mapped),
    [4, 2, 2],
  );
  assert.equal(cov[0].matched + cov[0].gaps, 4);
  const refused = await buildMap(structuredClone(scope), units, { rank, save: () => false });
  assert.equal(refused.failed.length, 8);
});

test("re-import: added, changed, moved and removed lessons, with the same ids", () => {
  const d = diffCurriculum(scope, revised);
  assert.deepEqual(d.counts, { added: 1, changed: 1, removed: 1, same: 6, moved: 2 });
  const row = (re) => d.units.flatMap((u) => u.lessons).find((l) => re.test(l.title));
  const ratio = named(scope, /Equivalent ratios/);
  assert.deepEqual(
    changedLessons(d).find((x) => x.lessonId === ratio.id),
    {
      curriculumId: scope.id,
      lessonId: ratio.id,
      fields: ["objective"],
    },
  );
  assert.equal(row(/one-step/).status, "removed");
  assert.equal(row(/inequalities/).status, "added");
});

test("re-import: the teacher's edits stay, chosen units only, no duplicates", () => {
  const mine = mapped(structuredClone(scope));
  const ratio = named(mine, /Equivalent ratios/);
  editFact(ratio, "objective", "My objective");
  const u1 = mine.units[0].id;
  const d = diffCurriculum(mine, revised);
  assert.deepEqual(
    d.units[0].lessons[1].fields.map((f) => [f.field, f.kept]),
    [["objective", true]],
  );
  assert.ok(!changedLessons(d).some((x) => x.lessonId === ratio.id));
  const next = applyUpdate(mine, revised, [u1], revisedSource, NOW);
  assert.equal(value(named(next, /Equivalent ratios/), "objective"), "My objective");
  assert.match(named(next, /Equivalent ratios/).facts.objective.file.v, /find and explain/);
  assert.deepEqual(next.units.slice(1), mine.units.slice(1));
  assert.deepEqual(
    next.units[0].lessons.map((l) => value(l, "title").slice(0, 9)),
    ["Lesson 1:", "Lesson 2:", "Lesson 4:", "Lesson 3:"],
  );
  assert.equal(next.sources.length, 2);
  const all = applyUpdate(
    next,
    revised,
    revised.units.map((u) => u.id),
    revisedSource,
    NOW,
  );
  const ids = lessonsOf(all).map((x) => x.lesson.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(all.sources.length, 2);
  assert.ok(named(all, /one-step/).gone);
  const again = diffCurriculum(all, revised);
  assert.deepEqual([again.counts.added, again.counts.removed, again.counts.changed], [0, 0, 0]); // the same file again changes nothing
});

test("re-import: changed content marks the map row out of date and unapproves the lesson", () => {
  const mine = mapped(structuredClone(scope));
  named(mine, /Equivalent ratios/).approved = true;
  const next = applyUpdate(mine, revised, [mine.units[0].id], revisedSource, NOW);
  const l = named(next, /Equivalent ratios/);
  assert.equal(l.map.stale, true);
  assert.equal(l.approved, false);
  assert.equal(named(next, /Unit rates/).map.stale, undefined);
});

test("reordering stops at the ends; a source record never holds text unless it was asked for", () => {
  const list = [{ id: "a" }, { id: "b" }];
  assert.equal(move(list, "a", -1), false);
  assert.equal(move(list, "a", 1), true);
  assert.deepEqual(
    list.map((x) => x.id),
    ["b", "a"],
  );
  assert.ok(!("text" in sourceRecord({ id: "s-1", name: "x", kind: "text" }, { now: NOW })));
});
