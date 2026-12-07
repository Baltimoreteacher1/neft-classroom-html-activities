// The family resource graph: generated from the site's own sources, current, and the only place Luma's
// grade-and-skill recommendations come from.
//   node --test tools/luma-resources.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ROUTE_ALLOW, validateAction } from "../lp/assets/luma/contract.js";
import { findPractice, gradeIn, practiceAnswer, practiceFor } from "../lp/assets/luma/find.js";
import { guardReply, match } from "../lp/assets/luma/knowledge.js";
import { PRACTICE_INDEX } from "../lp/assets/luma/practice-index.generated.js";
import { ROUTE_LABELS } from "../lp/assets/luma/settings.js";
import {
  buildGraph,
  GRAPH_FILE,
  graphText,
  INDEX_FILE,
  indexText,
  practiceIndex,
  validateGraph,
  verifyRoute,
} from "./lp/resource-graph.mjs";

const graph = buildGraph();
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("the committed graph and practice index match their sources", () => {
  const stale = "run node tools/lp/build-site.mjs";
  assert.equal(read(GRAPH_FILE), graphText(graph), stale);
  assert.equal(read(INDEX_FILE), indexText(practiceIndex()), stale);
});

test("every resource has a page that exists and no dangling link", () => {
  assert.deepEqual(validateGraph(graph), []);
  assert.ok(graph.total > 150);
});

test("validation catches a made-up page, a broken relation and a missing allowlisted route", () => {
  const bad = structuredClone(graph);
  bad.resources[0].route = "/practice/grades-9-9/";
  bad.resources[1].related = ["set:nope"];
  bad.resources = bad.resources.filter((r) => r.id !== "page:/search/");
  const errors = validateGraph(bad).join("\n");
  assert.match(errors, /does not exist/);
  assert.match(errors, /related set:nope is missing/);
  assert.match(errors, /offers page:\/search\/, which is not in the graph/);
});

test("a lab route counts only when the lab registers that view", () => {
  assert.equal(verifyRoute("/access-practice-lab/family-start")?.method, "lab-view");
  assert.equal(verifyRoute("/access-practice-lab/family")?.method, "lab-view");
  assert.equal(verifyRoute("/access-practice-lab/no-such-view"), null);
});

test("a field with no source stays empty instead of being filled in", () => {
  const set = graph.resources.find((r) => r.kind === "practice-set");
  assert.equal(set.prerequisites, null);
  assert.deepEqual(set.guidance, { family: null, student: null });
  assert.equal(set.languages.es, null);
  for (const r of graph.resources) assert.notEqual(r.languages.es, "reviewed", r.id);
});

test("grade and skill lead to the one matching practice page", () => {
  const pick = (q, grade) => findPractice(q, grade)?.route ?? null;
  assert.equal(pick("Where is reading practice for grade 4?"), "/practice/grades-4-5/reading/");
  assert.equal(
    pick("necesito practicar escritura para sexto grado"),
    "/practice/grades-6-8/writing/",
  );
  assert.equal(
    pick("listening activities for my 3rd grade son"),
    "/practice/grades-2-3/listening/",
  );
  assert.equal(
    pick("my daughter needs speaking practice", "6-8"),
    "/practice/grades-6-8/speaking/",
  );
  assert.equal(
    pick("speaking practice", "6-8"),
    null,
    "a saved grade alone does not mean it is for a child",
  );
  assert.equal(pick("I need speaking practice for my English", "6-8"), null, "adult practice");
  assert.equal(
    pick("reading and writing practice grade 5"),
    null,
    "two skills: let the topic answer",
  );
  assert.equal(pick("how is reading graded in grade 5"), null, "not looking for practice");
  assert.equal(pick("reading practice for grade 1"), null, "no grade 1 sets in this index");
  assert.equal(gradeIn("my son is in fifth grade"), "4-5");
});

test("every recommendation is an allowlisted, existing page with true counts", () => {
  assert.equal(PRACTICE_INDEX.length, 12);
  for (const row of PRACTICE_INDEX) {
    assert.ok(ROUTE_ALLOW.includes(row.route), row.route);
    assert.deepEqual(validateAction({ type: "go", route: row.route }), {
      type: "go",
      route: row.route,
    });
    const sets = graph.resources.filter(
      (r) => r.kind === "practice-set" && r.route.startsWith(row.route),
    );
    assert.equal(sets.length, row.sets, row.route);
    const answer = practiceAnswer(row);
    for (const text of [answer.en, answer.es]) assert.doesNotMatch(text, /\{|undefined|NaN/);
  }
});

/** The order ask() uses: the safety screen, then the topic, then whether a grade-and-skill request outranks it. */
const asked = (q, saved = "") => {
  const guarded = guardReply(q);
  if (guarded) return `guard:${guarded.kind}`;
  const topic = match(q);
  return practiceFor(q, saved, topic?.id)?.route ?? (topic ? `topic:${topic.id}` : "ai-or-unsure");
};

test("a practice request wins over a topic that only shares a word with it", () => {
  assert.equal(
    asked("listening activities for my 3rd grade son"),
    "/practice/grades-2-3/listening/",
  );
  assert.equal(
    asked("Where is listening practice for grade 4?"),
    "/practice/grades-4-5/listening/",
  );
  assert.equal(
    asked("my daughter needs speaking practice", "6-8"),
    "/practice/grades-6-8/speaking/",
  );
  assert.equal(
    asked("mi hijo de cuarto grado necesita practicar hablar"),
    "/practice/grades-4-5/speaking/",
  );
  assert.equal(
    asked("Necesito práctica de escritura para mi hijo de cuarto grado"),
    "/practice/grades-4-5/writing/",
  );
  assert.equal(
    asked("writing practice for me to do with my son in grade 4"),
    "/practice/grades-4-5/writing/",
  );
  assert.equal(asked("I want to learn English, speaking practice", "6-8"), "topic:learn-english");
});

test("a worry, or a grade with no sets, never gets another grade's worksheet", () => {
  const worry = "my daughter's teacher says she needs to repeat grade 3 because of reading";
  assert.doesNotMatch(asked(worry), /^\/practice/);
  for (const q of [
    "reading practice for my son in 1st grade",
    "reading practice for my kindergarten daughter",
  ])
    assert.equal(findPractice(q, "6-8"), null, q);
  assert.equal(
    findPractice("My son is a 4th grader and needs reading practice", "6-8")?.grade,
    "4-5",
  );
});

test("naming a child's grade level is not asking for their grades", () => {
  for (const q of [
    "reading practice for my son in 1st grade",
    "my son is in grade 4 and needs reading practice",
  ])
    assert.equal(guardReply(q), null, q);
  for (const q of [
    "what grades did my son get",
    "what is my son's reading level in 4th grade",
    "cual es la calificacion de mi hijo de quinto grado",
    "my son got a 70 grade on the test",
    "my daughter got a grade 2 in math",
  ])
    assert.equal(guardReply(q)?.kind, "record", q);
});

test("every page Luma offers has a name, and equal times read as one number", () => {
  for (const route of ROUTE_ALLOW)
    if (route !== "/" && PRACTICE_INDEX.some((r) => r.route === route))
      assert.ok(ROUTE_LABELS[route]?.en && ROUTE_LABELS[route]?.es, route);
  for (const row of PRACTICE_INDEX) {
    const { en, es } = practiceAnswer(row);
    assert.doesNotMatch(`${en} ${es}`, /\b(\d+) (?:to|a) \1\b/, row.route);
  }
});

test("early-grade units are recorded as early grades", () => {
  for (const r of graph.resources.filter(
    (r) => r.kind === "unit" && /\/grade-[01]\//.test(r.route),
  ))
    assert.deepEqual(r.gradeBands, ["K-1"], r.id);
});
