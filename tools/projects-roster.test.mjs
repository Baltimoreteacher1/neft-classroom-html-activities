import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { getProject } from "../curriculum/projects/studio/projects.mjs";
import { fresh } from "../curriculum/projects/studio/state.mjs";
import { isTeacherSurface } from "../functions/_lib/teacher-surface.js";
import {
  addBackups,
  cleanCell,
  csvCell,
  loadRoster,
  loadScores,
  parseBackup,
  pruneScores,
  RUBRIC_ROWS,
  removeStudent,
  rosterCSV,
  safeLabel,
  saveRoster,
  scoreFor,
  setScore,
  statusOf,
} from "../math/projects/portfolio/roster.mjs";

const project = getProject("unit-3-a");
const save = (patch = {}) =>
  JSON.stringify({ ...fresh(project), stage: 2, vision: "Sell more smoothies", ...patch });
const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
};

test("a real backup becomes a small, capped record", () => {
  const cell = parseBackup("unit-3-a-project-backup.json", save({ claim: "x".repeat(5000) }));
  assert.equal(cell.id, "unit-3-a");
  assert.equal(cell.step, 3);
  assert.equal(cell.total, 6);
  assert.ok(cell.words.claim.length <= 1500);
  assert.equal(statusOf(cell).key, "going");
  assert.equal(statusOf(null).key, "none");
});

test("hostile or wrong files are refused with a plain message", () => {
  for (const text of [
    "not json",
    "[]",
    "null",
    JSON.stringify({ version: 2, projectId: "unit-3-a" }),
    JSON.stringify({ version: 1, projectId: "nope" }),
    JSON.stringify({ version: 1, projectId: "__proto__" }),
    JSON.stringify(fresh(project)), // nothing done yet
    "x".repeat(1_600_000),
  ])
    assert.throws(() => parseBackup("f.json", text), /f\.json/);
});

test("markup and prototype keys never reach the record as anything but text", () => {
  const evil = save({
    vision: "<img src=x onerror=alert(1)>",
    design: { __proto__: { polluted: 1 }, a: "<b>" },
  });
  const cell = parseBackup(
    "f.json",
    evil.replace('"design"', '"__proto__":{"polluted":1},"design"'),
  );
  assert.equal({}.polluted, undefined);
  assert.equal(cell.words.vision, "<img src=x onerror=alert(1)>"); // stored as text; the view uses textContent
});

test("labels are cleaned and limits hold", () => {
  assert.equal(safeLabel("  <b>A.B.</b>\n"), "bA.B./b");
  assert.equal(safeLabel("x".repeat(99)).length, 40);
  const none = addBackups({}, "  ", [{ name: "a", text: save() }]);
  assert.match(none.errors[0], /label/);
  const many = addBackups(
    {},
    "S1",
    Array.from({ length: 41 }, () => ({ name: "a", text: save() })),
  );
  assert.match(many.errors[0], /at most 40/);
  const ok = addBackups({}, "S1", [
    { name: "good.json", text: save() },
    { name: "bad.json", text: "nope" },
  ]);
  assert.equal(ok.added, 1);
  assert.equal(ok.errors.length, 1);
  assert.ok(ok.roster.S1["unit-3-a"]);
  const proto = addBackups({}, "__proto__", [{ name: "g", text: save() }]);
  assert.equal(Object.getPrototypeOf(proto.roster), Object.prototype);
});

test("CSV cells cannot run as spreadsheet formulas", () => {
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(csvCell("+1"), "'+1");
  assert.equal(csvCell("-1"), "'-1");
  assert.equal(csvCell("@SUM(A1)"), "'@SUM(A1)");
  assert.equal(csvCell('say "hi", ok'), '"say ""hi"", ok"');
});

test("scores clamp to 1-4 and the CSV carries them", () => {
  const roster = addBackups({}, "S1", [{ name: "g", text: save() }]).roster;
  let scores = setScore({}, "S1", "unit-3-a", { rubric: [4, 9, 3, -1, 2], comment: "=1+1" });
  assert.deepEqual(scoreFor(scores, "S1", "unit-3-a").rubric.length, RUBRIC_ROWS);
  assert.ok(scoreFor(scores, "S1", "unit-3-a").rubric.every((n) => n >= 0 && n <= 4));
  const csv = rosterCSV(roster, scores);
  assert.match(csv.split("\n")[0], /^Student,Unit,Project,Status,Checks matched/);
  assert.match(csv, /'=1\+1/);
  assert.equal(csv.trim().split("\n").length, 2);
});

test("stored data that was tampered with loads as nothing, not an error", () => {
  const storage = memory();
  storage.setItem(
    "nt-project-roster:v1",
    JSON.stringify({ "<x>": { "unit-3-a": { id: "other" } }, "": 1, ok: { bogus: {} } }),
  );
  storage.setItem(
    "nt-project-teacher:v1",
    JSON.stringify({
      "S1|bogus": { rubric: [1] },
      "S1|unit-3-a": { rubric: ["x", 5, 2], comment: 7 },
    }),
  );
  const roster = loadRoster(storage);
  assert.deepEqual(
    Object.values(roster).flatMap((c) => Object.keys(c)),
    [],
  );
  const scores = loadScores(storage);
  assert.deepEqual(Object.keys(scores), ["S1|unit-3-a"]);
  assert.deepEqual(scoreFor(scores, "S1", "unit-3-a").rubric.slice(0, 3), [0, 0, 2]);
  assert.equal(saveRoster(storage, {}), true);
  assert.equal(
    saveRoster(
      {
        setItem() {
          throw new Error("quota");
        },
      },
      {},
    ),
    false,
  );
});

test("object-key and separator labels cannot break the roster", () => {
  for (const name of ["__proto__", "constructor", "prototype"]) assert.equal(safeLabel(name), "");
  assert.equal(safeLabel("A|B"), "AB");
  const r = addBackups({}, "constructor", [{ name: "g", text: save() }]);
  assert.match(r.errors[0], /label/);
});

test("labels that clean to the same text merge instead of overwriting", () => {
  const storage = memory();
  const a = addBackups({}, "AB", [{ name: "g", text: save() }]).roster;
  storage.setItem("nt-project-roster:v1", JSON.stringify({ " AB": a.AB, "AB<": {} }));
  const roster = loadRoster(storage);
  assert.deepEqual(Object.keys(roster), ["AB"]);
  assert.ok(roster.AB["unit-3-a"]);
});

test("stored cells are re-checked and capped; a bad one cannot break the view", () => {
  const good = parseBackup("g", save());
  assert.equal(
    cleanCell({ ...good, words: { ...good.words, claim: "z".repeat(9000) } }).words.claim.length,
    1500,
  );
  const rough = cleanCell({
    id: "unit-3-a",
    step: "9".repeat(1e5),
    checks: -4,
    words: { evidence: "no" },
    changes: "x",
  });
  assert.deepEqual(rough.changes, []);
  assert.equal(rough.step, 1);
  assert.equal(rough.checks, 0);
  assert.equal(rough.words.evidence.length, 3);
  assert.equal(cleanCell({ id: "nope", words: {} }), null);
  assert.equal(cleanCell({ id: "unit-3-a" }), null);
  const storage = memory();
  storage.setItem(
    "nt-project-roster:v1",
    JSON.stringify(
      Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`S${i}`, { "unit-3-a": good }])),
    ),
  );
  assert.equal(Object.keys(loadRoster(storage)).length, 60);
});

test("removing a student removes their scores, so a reused label starts clean", () => {
  const roster = addBackups({}, "AB", [{ name: "g", text: save() }]).roster;
  const scores = setScore({}, "AB", "unit-3-a", { rubric: [4, 4, 4, 4], comment: "hi" });
  const gone = removeStudent(roster, "AB");
  assert.deepEqual(pruneScores(scores, gone), {});
  assert.deepEqual(Object.keys(pruneScores(scores, roster)), ["AB|unit-3-a"]);
});

test("CSV guards formulas hidden behind leading spaces or invisible marks", () => {
  assert.equal(csvCell(" =1+1"), "' =1+1");
  assert.equal(csvCell("\u200e=1"), "'\u200e=1");
  assert.equal(csvCell("\t=1"), "'\t=1");
  assert.equal(csvCell("plain"), "plain");
});

test("every file the portfolio page loads is served to everyone (none is a gated teacher path)", () => {
  // The Cloudflare middleware answers 401 for any path it reads as a teacher surface. The Teacher view
  // module was once named view-teacher.mjs: every local check passed and production could not load it.
  const dir = new URL("../math/projects/portfolio/", import.meta.url);
  const served = readdirSync(dir).filter((f) => /\.(mjs|js|css)$/.test(f));
  assert.ok(served.includes("view-class.mjs"));
  for (const f of served) assert.equal(isTeacherSurface(`/math/projects/portfolio/${f}`), false, f);
});
