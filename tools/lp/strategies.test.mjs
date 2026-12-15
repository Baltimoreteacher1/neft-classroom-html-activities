// Strategy Studio: rules, data layer, recommendations, content validator and wiring.
//   node --test tools/lp/strategies.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  BACKUP_FORMAT,
  createStore,
  migrate,
  OFFICIAL_KEY,
  ROSTER_KEY,
  SCHEMA_VERSION,
  STATE_KEY,
} from "../../lp/assets/strategies/data.js";
import { demoSeed } from "../../lp/assets/strategies/demo.js";
import * as E from "../../lp/assets/strategies/engine.js";
import { organizerHtml, organizerText } from "../../lp/assets/strategies/organizer.js";
import * as R from "../../lp/assets/strategies/recommend.js";
import { loadStrategyData } from "./strategies/load.mjs";
import { taxonomyIndex, validateActivity, validateCatalog } from "./strategies/schema.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const TODAY = "2026-12-14";
const sd = loadStrategyData(ROOT);
const index = JSON.parse(
  fs.readFileSync(path.join(ROOT, "lp/assets/strategies/index.json"), "utf8"),
);

/** A Map-backed localStorage stand-in. */
function memStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _m: m,
  };
}
const student = (levels, profile = {}, overall) => ({
  id: "x",
  alias: "x",
  official: levels ? [{ year: "2025-26", levels, overall }] : [],
  profile,
});

/* ---------- tiers and levels ---------- */
test("tier logic: floor(level) 1-2 high, 3 moderate, 4+ light, none unscored", () => {
  assert.equal(E.tierOf(1.0), "high");
  assert.equal(E.tierOf(2.9), "high");
  assert.equal(E.tierOf(3.0), "moderate");
  assert.equal(E.tierOf(3.9), "moderate");
  assert.equal(E.tierOf(4.0), "light");
  assert.equal(E.tierOf(6.0), "light");
  assert.equal(E.tierOf(null), null);
  assert.equal(E.tierOf(Number.NaN), null);
});
test("parseLevel accepts 1.0-6.0 with one decimal only", () => {
  assert.equal(E.parseLevel("3.4"), 3.4);
  assert.equal(E.parseLevel("6"), 6);
  for (const bad of ["0.9", "6.1", "3.45", "abc", "-2", "7"])
    assert.equal(E.parseLevel(bad), null, bad);
  assert.equal(E.parseLevel(""), null);
});
test("domain level: newest of official/teacher wins; estimate only as a fallback and stays labelled", () => {
  const s = student(
    { Speaking: 2.1 },
    {
      teacherLevels: { Speaking: { value: 3.2, date: "2026-10-01" } },
      estimates: { Writing: { value: 3.5, date: "2026-11-01" } },
    },
  );
  assert.deepEqual(E.domainLevel(s, "Speaking"), {
    value: 3.2,
    source: "teacher",
    date: "2026-10-01",
  });
  const older = student(
    { Speaking: 2.1 },
    { teacherLevels: { Speaking: { value: 3.2, date: "2025-01-01" } } },
  );
  assert.equal(E.domainLevel(older, "Speaking").source, "official");
  assert.equal(E.domainLevel(s, "Writing").source, "estimate");
  const both = student(
    { Writing: 2.0 },
    { estimates: { Writing: { value: 5.5, date: "2026-11-01" } } },
  );
  assert.equal(
    E.domainLevel(both, "Writing").source,
    "official",
    "a practice estimate never outranks an official level",
  );
});

/* ---------- program rules ---------- */
test("newcomer: overall 1.0-1.7 AND at most one year in US schools", () => {
  assert.equal(E.isNewcomer(student({}, { yearsUs: 1 }, 1.7), TODAY), true);
  assert.equal(E.isNewcomer(student({}, { yearsUs: 1 }, 1.8), TODAY), false);
  assert.equal(E.isNewcomer(student({}, { yearsUs: 2 }, 1.2), TODAY), false);
  assert.equal(
    E.isNewcomer(student({}, {}, 1.2), TODAY),
    false,
    "unknown years in US is not a newcomer",
  );
  assert.equal(
    E.isNewcomer(student({}, { yearsUs: 0, exitDate: "2026-01-01" }, 1.2), TODAY),
    false,
  );
});
test("long-term and approaching: 6+ years vs 4-5 years in ESOL, exited students neither", () => {
  assert.equal(E.isApproachingLongTerm({ yearsEsol: 4 }, TODAY), true);
  assert.equal(E.isApproachingLongTerm({ yearsEsol: 5 }, TODAY), true);
  assert.equal(E.isApproachingLongTerm({ yearsEsol: 6 }, TODAY), false);
  assert.equal(E.isLongTerm({ yearsEsol: 6 }, TODAY), true);
  assert.equal(E.isLongTerm({ yearsEsol: 3 }, TODAY), false);
  assert.equal(E.isLongTerm({ yearsEsol: 8, exitDate: "2026-06-01" }, TODAY), false);
});
test("recently exited (RML): exit date within the last two years, not in the future", () => {
  assert.equal(E.isRecentlyExited({ exitDate: "2025-01-01" }, TODAY), true);
  assert.equal(E.isRecentlyExited({ exitDate: "2024-12-14" }, TODAY), true);
  assert.equal(E.isRecentlyExited({ exitDate: "2024-12-13" }, TODAY), false);
  assert.equal(E.isRecentlyExited({ exitDate: "2027-01-01" }, TODAY), false);
});
test("snapshot counts the demo class consistently", () => {
  const d = demoSeed();
  const list = d.roster.map((r) => ({
    id: r.id,
    alias: r.alias,
    official: d.official[r.id] || [],
    profile: d.state.profiles[r.id],
  }));
  const s = E.snapshot(list, TODAY);
  assert.equal(s.total, 12);
  assert.equal(s.active, 11);
  assert.equal(s.recentlyExited, 1);
  assert.equal(s.refusals, 1);
  assert.equal(
    s.newcomers,
    3,
    "Ari, Bo, and Kai (no score yet, teacher-observed 1.5, new this year)",
  );
  assert.equal(s.longTerm, 3, "Gus, Hal, Ivy");
  assert.equal(s.approachingLongTerm, 2, "Eli, Fen");
  assert.equal(s.interrupted, 1);
  const tiers = E.tierGroups(list, "Writing", TODAY);
  assert.equal(tiers.unscored.length, 1);
  assert.equal(
    tiers.high.length + tiers.moderate.length + tiers.light.length + tiers.unscored.length,
    11,
  );
});

/* ---------- CSV ---------- */
test("CSV template validates cleanly", () => {
  const r = E.validateRosterCsv(E.CSV_TEMPLATE);
  assert.deepEqual(r.errors, []);
  assert.equal(r.rows.length, 2);
  assert.equal(r.rows[0].official.levels.Listening, 3.1);
});
test("CSV row validation reports line, field and code; bad rows are not imported", () => {
  const csv = `nickname,class,grade,overall,listening,score_year,years_us,interrupted,exit_date,parent_refusal,shoe_size
Maria Gonzalez Lopez,P1,7,,,,1,N,,N,
Ok,P1,13,,,,,,,,
Ok2,P1,7,7.2,,2025-26,,,,,
Ok3,P1,7,3.2,,,,,,,
Ok4,P1,7,,,,x,maybe,2026-02-30,N,
Ok5,P1,K,,,,0,Y,2026-01-01,yes,
ok5,P1,1,,,,,,,,`;
  const r = E.validateRosterCsv(csv);
  const codes = r.errors.map((e) => `${e.line}:${e.field}:${e.code}`);
  for (const c of [
    "1:shoe_size:unknownColumn",
    "2:nickname:fullName",
    "3:grade:grade",
    "4:overall:level",
    "5:score_year:yearNeeded",
    "6:years_us:years",
    "6:interrupted:yesNo",
    "6:exit_date:date",
    "8:nickname:duplicate",
  ])
    assert.ok(codes.includes(c), `missing ${c} in ${codes.join(" ")}`);
  assert.deepEqual(
    r.rows.map((x) => x.alias),
    ["Ok5"],
  );
  assert.equal(r.rows[0].profile.grade, 0);
  assert.equal(r.rows[0].profile.interrupted, true);
  assert.equal(E.validateRosterCsv("grade\n7").errors[0].code, "noNickname");
});
test("CSV parser handles quotes; export guards spreadsheet formulas", () => {
  assert.deepEqual(E.parseCsv('a,"b, c","d ""e"""\n'), [["a", "b, c", 'd "e"']]);
  assert.equal(E.toCsv(["n"], [["=HYPERLINK(1)"], ["+1"], ["ok"]]), "n\n'=HYPERLINK(1)\n'+1\nok\n");
  assert.ok(E.looksLikeFullName("Ana Maria"));
  assert.ok(!E.looksLikeFullName("A.R."));
  assert.ok(!E.looksLikeFullName("Kai"));
});

/* ---------- filters <-> URL ---------- */
test("filters round-trip through the URL and drop unknown values", () => {
  const allowed = {
    domain: new Set(["Speaking", "Writing"]),
    grade: new Set(["6-8"]),
    practice: new Set(),
    klu: new Set(["Argue"]),
    phase: new Set(),
    focus: new Set(),
    format: new Set(["routine"]),
  };
  const f = E.filtersFromQuery(
    "?domain=Writing,Speaking,Evil&grade=6-8&klu=Argue&format=routine&q=debate&show=saved",
    allowed,
  );
  assert.deepEqual(f.domain, ["Writing", "Speaking"]);
  assert.equal(f.saved, true);
  const q = E.filtersToQuery(f);
  assert.equal(
    q,
    "?q=debate&domain=Speaking%2CWriting&grade=6-8&klu=Argue&format=routine&show=saved",
  );
  assert.deepEqual(E.filtersFromQuery(q, allowed), { ...f, domain: ["Speaking", "Writing"] });
  assert.equal(E.filtersToQuery(E.filtersFromQuery("", allowed)), "");
});
test("applyFilters: OR within a facet, AND across facets, grade bands overlap", () => {
  const all = E.applyFilters(index, {
    q: "",
    domain: [],
    grade: [],
    practice: [],
    klu: [],
    phase: [],
    focus: [],
    format: [],
  });
  assert.equal(all.length, index.length);
  const w = E.applyFilters(index, {
    q: "",
    domain: ["Writing"],
    grade: ["K"],
    practice: [],
    klu: [],
    phase: [],
    focus: [],
    format: [],
  });
  assert.ok(w.length > 0);
  for (const a of w) assert.ok(a.domains.includes("Writing") && a.g[0] === 0);
  const s = E.applyFilters(index, {
    q: "because but",
    domain: [],
    grade: [],
    practice: [],
    klu: [],
    phase: [],
    focus: [],
    format: [],
  });
  assert.ok(s.some((a) => a.slug === "because-but-so"));
  const saved = E.applyFilters(
    index,
    {
      q: "",
      saved: true,
      domain: [],
      grade: [],
      practice: [],
      klu: [],
      phase: [],
      focus: [],
      format: [],
    },
    new Set(["jigsaw"]),
  );
  assert.deepEqual(
    saved.map((a) => a.slug),
    ["jigsaw"],
  );
});

/* ---------- letters ---------- */
test("letter merge fills fields and never leaves raw placeholders", () => {
  const out = E.mergeLetter(
    ["Dear family of {{studentName}},", "From {{teacherName}} on {{date}}."],
    { studentName: "Ari", teacherName: " " },
  );
  assert.deepEqual(out, ["Dear family of Ari,", "From __________ on __________."]);
  for (const t of sd.letters.templates)
    for (const l of ["en", "es", "fr"])
      for (const p of E.mergeLetter(t.body[l], {})) assert.ok(!/\{\{/.test(p), `${t.id}.${l}`);
});

/* ---------- goals ---------- */
test("goal status comes only from rated evidence and dates", () => {
  const g = (evidence, extra = {}) => ({
    created: "2026-11-01",
    due: "2027-02-01",
    evidence,
    ...extra,
  });
  assert.equal(E.goalStatus(g([]), TODAY), "on-track");
  assert.equal(
    E.goalStatus(
      g([
        { date: "2026-12-01", rating: "meets" },
        { date: "2026-12-10", rating: "exceeds" },
      ]),
      TODAY,
    ),
    "met",
  );
  assert.equal(
    E.goalStatus(
      g([
        { date: "2026-12-01", rating: "not-yet" },
        { date: "2026-12-10", rating: "not-yet" },
      ]),
      TODAY,
    ),
    "at-risk",
  );
  assert.equal(
    E.goalStatus(g([{ date: "2026-11-01", rating: "approaching" }], { due: "2026-12-30" }), TODAY),
    "at-risk",
    "quiet 21+ days, due within 30",
  );
  assert.equal(E.goalStatus(g([], { due: "2026-12-01" }), TODAY), "at-risk", "overdue");
  assert.equal(E.goalStatus(g([], { met: true }), TODAY), "met");
  assert.equal(E.nextStep(g([]), TODAY).key, "ss.next.baseline");
  assert.equal(
    E.nextStep(g([{ date: "2026-12-10", kind: "practice" }]), TODAY).key,
    "ss.next.baseline",
    "unrated practice never moves a goal",
  );
  assert.equal(
    E.nextStep(g([{ date: "2026-12-10", rating: "not-yet" }]), TODAY).key,
    "ss.next.revise",
  );
  assert.equal(
    E.nextStep(g([{ date: "2026-12-10", rating: "not-yet", revisionOf: "2026-12-01" }]), TODAY).key,
    "ss.next.reteach",
  );
  assert.equal(
    E.nextStep(g([{ date: "2026-12-10", rating: "approaching" }]), TODAY).tier,
    "moderate",
  );
  assert.equal(E.dueSoon(g([], { due: "2026-12-20" }), TODAY), true);
  assert.equal(E.dueSoon(g([], { due: "2027-01-20" }), TODAY), false);
});

/* ---------- insights ---------- */
test("usage events keep only time, type and id; insights count and paginate", () => {
  let ev = [];
  ev = E.logEvent(ev, "view", "jigsaw", "2026-12-01T10:00:00Z");
  ev = E.logEvent(ev, "view", "jigsaw", "2026-12-02T10:00:00Z");
  ev = E.logEvent(ev, "print", "think-pair-share", "2026-12-03T10:00:00Z");
  assert.equal(E.logEvent(ev, "hack", "x").length, 3);
  assert.equal(E.logEvent(ev, "view", "<script>").length, 3);
  const rows = E.insightRows(ev, index, { from: "2026-12-02" });
  assert.equal(rows.find((r) => r.slug === "jigsaw").view, 1);
  assert.equal(E.atAGlance(E.insightRows(ev, index)).activity.slug, "jigsaw");
  assert.equal(E.paginate([1, 2, 3, 4, 5], 2, 9).page, 3);
  assert.deepEqual(
    E.sortRows(
      [
        { view: 1, title: { en: "b" } },
        { view: 3, title: { en: "a" } },
      ],
      "view",
    ).map((r) => r.view),
    [3, 1],
  );
});

/* ---------- data layer ---------- */
test("migrations: v0 and v1 saves reach the current schema without losing data", () => {
  const v0 = migrate({
    savedActivities: ["jigsaw"],
    plans: [{ date: "2026-12-01", slug: "jigsaw" }],
    goals: [{ id: "g" }],
  });
  assert.equal(v0.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(v0.saved, ["jigsaw"]);
  assert.equal(v0.planner[0].slug, "jigsaw");
  assert.ok(v0.planner[0].id);
  assert.deepEqual(v0.goals[0].evidence, []);
  assert.ok(!("savedActivities" in v0));
  const future = migrate({ schemaVersion: SCHEMA_VERSION + 1, saved: ["x"] });
  assert.equal(future.readOnly, true);
  assert.deepEqual(migrate(null).saved, []);
  assert.deepEqual(migrate("junk").saved, []);
});
test("students are written once to the shared Teacher Hub roster; levels keep their source", () => {
  const ls = memStorage({
    [ROSTER_KEY]: JSON.stringify([
      { id: "P2|Zed|6-8", section: "P2", alias: "Zed", band: "6-8", ledger: { keep: 1 } },
    ]),
  });
  const s = createStore(ls);
  const { rows } = E.validateRosterCsv(E.CSV_TEMPLATE);
  s.upsertStudents(rows);
  s.upsertStudents(rows); // idempotent
  const roster = JSON.parse(ls.getItem(ROSTER_KEY));
  assert.equal(roster.length, 3);
  assert.deepEqual(roster[0].ledger, { keep: 1 }, "existing Hub fields survive");
  assert.equal(JSON.parse(ls.getItem(OFFICIAL_KEY))["Period 2|A.R.|6-8"][0].levels.Writing, 1.9);
  const id = "Period 2|A.R.|6-8";
  s.setEstimates(id, { Writing: 5.5 }, TODAY);
  const st = s.students().find((x) => x.id === id);
  assert.equal(E.domainLevel(st, "Writing").source, "official");
  s.setTeacherLevel(id, "Speaking", "3.5", TODAY);
  assert.equal(
    E.domainLevel(
      s.students().find((x) => x.id === id),
      "Speaking",
    ).source,
    "teacher",
  );
  s.removeStudents([id]);
  assert.equal(JSON.parse(ls.getItem(ROSTER_KEY)).length, 2);
  assert.ok(!(id in JSON.parse(ls.getItem(OFFICIAL_KEY))));
});
test("backup and restore round-trip every site key; foreign keys and bad files are refused", () => {
  const ls = memStorage({
    "lp:prefs": '{"x":1}',
    "accessPracticeLab:v1:Reading:A": '{"complete":[1]}',
    "accessTeacher:v1:goals": "{}",
    "other:key": "nope",
  });
  const a = createStore(ls);
  a.toggleSaved("jigsaw");
  a.upsertStudents(E.validateRosterCsv(E.CSV_TEMPLATE).rows);
  const file = JSON.parse(JSON.stringify(a.backup("2026-12-14T00:00:00Z")));
  assert.equal(file.format, BACKUP_FORMAT);
  assert.ok(!("other:key" in file.site));
  assert.ok(file.site[ROSTER_KEY]);
  const ls2 = memStorage();
  const b = createStore(ls2);
  assert.equal(b.restore(file).ok, true);
  assert.deepEqual(b.state.saved, ["jigsaw"]);
  assert.equal(b.students().length, 2);
  assert.equal(ls2.getItem("accessPracticeLab:v1:Reading:A"), '{"complete":[1]}');
  assert.equal(b.inspectBackup({ ...file, site: { "evil:key": "1" } }).error, "keys");
  assert.equal(b.inspectBackup({ format: "x" }).error, "format");
  assert.ok(JSON.parse(ls2.getItem(STATE_KEY)).schemaVersion === SCHEMA_VERSION);
});
test("demo mode never touches real storage", () => {
  const ls = memStorage();
  const s = createStore(ls, demoSeed);
  s.setDemo(true);
  assert.equal(s.students().length, 12);
  s.toggleSaved("jigsaw");
  s.upsertStudents([{ alias: "New", section: "X", official: null, profile: {} }]);
  assert.equal(ls.getItem(ROSTER_KEY), null);
  assert.ok(!JSON.parse(ls.getItem(STATE_KEY)).saved.includes("jigsaw"));
  s.setDemo(false);
  assert.equal(s.students().length, 0);
});
test("blocked storage still works for the visit", () => {
  const blocked = {
    length: 0,
    key: () => null,
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {},
  };
  const s = createStore(blocked);
  assert.equal(s.toggleSaved("jigsaw"), true);
  assert.deepEqual(s.state.saved, ["jigsaw"]);
});

/* ---------- recommendations, grouping, lessons ---------- */
test("recommendations: grade is a hard limit, domain ranks, every pick explains itself", () => {
  const recs = R.recommend(
    index,
    { grade: 0, domain: "Writing", phase: "closure", minutes: 10 },
    6,
  );
  assert.ok(recs.length > 0);
  for (const r of recs) {
    assert.ok(r.a.g[0] <= 0 && r.a.g[1] >= 0);
    assert.ok(r.a.domains.includes("Writing"));
    assert.ok(r.reasons.length > 0);
  }
  assert.deepEqual(
    R.recommend(index, { grade: 7, domain: "Writing" }, 3),
    R.recommend(index, { grade: 7, domain: "Writing" }, 3),
    "deterministic",
  );
  const mix = { high: 5, moderate: 2, light: 1, unscored: 0 };
  assert.equal(R.dominantTier(mix), "high");
  assert.equal(R.dominantTier({ high: 0, moderate: 0, light: 0 }), null);
  const withMix = R.recommend(index, { grade: 7, domain: "Speaking", mix }, 3);
  assert.ok(withMix.every((r) => r.reasons.some((x) => x.key === "ss.why.tier.high")));
  // Proficiency never removes grade-level strategies: the same candidates rank with or without a mix.
  assert.equal(
    R.recommend(index, { grade: 7, domain: "Speaking", mix }, 200).length,
    R.recommend(index, { grade: 7, domain: "Speaking" }, 200).length,
  );
});
test("grouping: similar and mixed groups cover every scored student once; unscored listed apart", () => {
  const d = demoSeed();
  const list = d.roster.map((r) => ({
    id: r.id,
    alias: r.alias,
    official: d.official[r.id] || [],
    profile: d.state.profiles[r.id],
  }));
  for (const mode of ["similar", "mixed"]) {
    const g = R.suggestGroups(list, [], TODAY, { domain: "Writing", size: 4, mode });
    const ids = g.groups.flatMap((x) => x.studentIds);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(ids.length + g.unscored.length, 11);
    assert.ok(g.groups.every((x) => x.reasonKey));
  }
  const strength = R.suggestGroups(list, [], TODAY, { basis: "strength", size: 3 });
  assert.ok(strength.groups.every((x) => x.params.domain));
  const rot = R.rotation(["g1", "g2", "g3"], ["A", "B", "C"]);
  assert.equal(rot.length, 3);
  for (const r of rot) assert.equal(new Set(r.slots.map((s) => s.station)).size, 3);
});
test("lesson builder: ten steps, minutes add up, no strategy repeats", () => {
  const steps = sd.supports.sequence;
  assert.equal(steps.length, 10);
  const lesson = R.buildLesson(index, steps, {
    grade: 6,
    subject: "science",
    domain: "Writing",
    klu: "Explain",
    minutes: 50,
  });
  assert.equal(lesson.steps.length, 10);
  assert.equal(lesson.total, 50);
  const picked = lesson.steps.map((s) => s.strategy).filter(Boolean);
  assert.equal(new Set(picked).size, picked.length);
  assert.ok(picked.length >= 8);
  for (const t of [20, 45, 50, 90, 240])
    assert.equal(
      R.splitMinutes(
        t,
        steps.map((s) => s.share),
      ).reduce((a, b) => a + b, 0),
      t,
    );
});

/* ---------- content ---------- */
test("catalog: 150 valid strategies covering every facet", () => {
  assert.ok(sd.activities.length >= 150);
  assert.deepEqual(
    validateCatalog(sd.activities, sd.taxonomy, {
      missionIds: new Set(sd.missions.map((m) => m.id)),
    }),
    [],
  );
  assert.equal(index.length, sd.activities.length);
});
test("validator negative controls catch broken activities", () => {
  const idx = taxonomyIndex(sd.taxonomy);
  const good = structuredClone(sd.activities[0]);
  assert.deepEqual(validateActivity(good, idx), []);
  const bad = (mut) => {
    const a = structuredClone(good);
    mut(a);
    return validateActivity(a, idx);
  };
  assert.ok(bad((a) => (a.domains = ["Smelling"])).length);
  assert.ok(bad((a) => (a.format = "routine") && (a.minutes = { min: 30, max: 40 })).length);
  assert.ok(bad((a) => (a.scaffolds.high.tips = [])).length);
  assert.ok(bad((a) => a.organizers[0].content.es.sections.pop()).length);
  assert.ok(
    bad((a) => (a.understand.contentExamples = a.understand.contentExamples.slice(0, 2))).length,
  );
  assert.ok(bad((a) => (a.subStrand = "not-a-strand")).length);
  assert.ok(
    validateCatalog([...sd.activities, structuredClone(good)], sd.taxonomy, {
      missionIds: new Set(),
    }).length,
    "duplicate slug",
  );
});
test("organizers render escaped, in both languages", () => {
  const org = structuredClone(sd.activities[0].organizers[0]);
  org.content.en.title = "<img src=x onerror=alert(1)>";
  assert.ok(!organizerHtml(org, "en").includes("<img"));
  assert.ok(organizerHtml(org, "es").includes('lang="es"'));
  assert.ok(organizerText(org, "en").length > 20);
});

/* ---------- wiring and privacy ---------- */
const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const clientFiles = walk(path.join(ROOT, "lp/assets/strategies")).filter(
  (f) => f.endsWith(".js") && !f.endsWith(".bundle.js"),
);
const strings = (() => {
  const all = {};
  for (const f of fs.readdirSync(path.join(ROOT, "tools/lp/data/i18n")))
    if (f.endsWith(".json"))
      Object.assign(
        all,
        JSON.parse(fs.readFileSync(path.join(ROOT, "tools/lp/data/i18n", f), "utf8")).strings,
      );
  return all;
})();
test("every ss.* key the client code names exists in English and Spanish", () => {
  const missing = [];
  for (const f of clientFiles) {
    const src = fs.readFileSync(f, "utf8");
    for (const m of src.matchAll(/["'`](ss\.[a-zA-Z0-9.-]+[a-zA-Z0-9])["'`]/g)) {
      const k = m[1];
      const ok = (x) => strings[x]?.en && strings[x]?.es;
      // A plural base names ".one"/".other"; a recommend() reason (ss.why.*) may be shown through a page's own copy.
      const why =
        k.startsWith("ss.why.") &&
        Object.keys(strings).some((x) => x.endsWith(`.why.${k.slice(7)}`) && ok(x));
      if (!ok(k) && !(ok(`${k}.one`) && ok(`${k}.other`)) && !why)
        missing.push(`${path.basename(f)}: ${k}`);
    }
  }
  assert.deepEqual(missing, []);
});
test("client code makes no third-party requests and puts nothing in storage outside its keys", () => {
  const unpublished = ["workspace", "packs"].flatMap((d) =>
    walk(path.join(ROOT, `tools/lp/${d}/client`)).filter((f) => f.endsWith(".js")),
  );
  for (const f of [
    ...clientFiles,
    ...unpublished,
    path.join(ROOT, "access-teacher/strategy-widgets.js"),
  ]) {
    const src = fs.readFileSync(f, "utf8");
    for (const m of src.matchAll(/fetch\(\s*([^)]*)\)/g))
      assert.match(
        m[1],
        /^["'`]\/(lp|access-practice-lab|api\/workspace)\//,
        `${path.basename(f)}: fetch(${m[1]})`,
      );
    assert.ok(
      !/XMLHttpRequest|sendBeacon|new WebSocket|navigator\.sendBeacon/.test(src),
      path.basename(f),
    );
    assert.ok(!/\beval\(|new Function\(/.test(src), path.basename(f));
  }
});
test("routes: /strategies is a front-layer prefix with a mount file", async () => {
  const { isFrontPath } = await import("../../functions/_lib/lp-front.js");
  assert.ok(isFrontPath("/strategies/"));
  assert.ok(isFrontPath("/strategies/jigsaw/"));
  assert.ok(fs.existsSync(path.join(ROOT, "functions/strategies/[[path]].js")));
  const routes = JSON.parse(fs.readFileSync(path.join(ROOT, "lp/routes.json"), "utf8")).routes.map(
    (r) => r.path,
  );
  for (const p of [
    "/strategies/",
    "/strategies/library/",
    "/strategies/class/",
    "/strategies/class/snapshot/",
    "/strategies/planner/",
    "/strategies/goals/",
    "/strategies/letters/",
    "/strategies/forms/",
    "/strategies/export/",
    "/strategies/insights/",
    "/strategies/modules/",
    "/strategies/evidence/",
    "/strategies/think-pair-share/",
  ])
    assert.ok(routes.includes(p), p);
});

/* ---------- regressions from the independent review (2026-12-14) ---------- */
test("practice estimates never make an overall level or a newcomer", () => {
  const s = {
    id: "x",
    alias: "x",
    official: [],
    profile: { yearsUs: 0, estimates: { Speaking: { value: 1.5 }, Writing: { value: 1.5 } } },
  };
  assert.equal(E.overallLevel(s), null);
  assert.equal(E.isNewcomer(s, TODAY), false);
  s.profile.teacherLevels = { Speaking: { value: 1.5, date: TODAY } };
  assert.equal(E.overallLevel(s)?.value, 1.5, "a teacher-observed level still counts");
});

test("recently exited uses calendar years, leap days included", () => {
  assert.equal(E.isRecentlyExited({ exitDate: "2024-02-28" }, "2026-02-28"), true);
  assert.equal(E.isRecentlyExited({ exitDate: "2024-02-29" }, "2026-03-01"), false);
});

test("CSV export guards formulas behind tabs, returns and spaces", () => {
  for (const v of ["\t=1+1", "\r=1", " =SUM(A1)", "\tplain"])
    assert.match(E.toCsv(["a"], [[v]]).split("\n")[1], /^"?'/);
});

test("a newer saved schema opens read-only with defaults instead of crashing", () => {
  const ls = memStorage({
    [STATE_KEY]: JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1, saved: "not-a-list" }),
  });
  const s = createStore(ls);
  assert.equal(s.readOnly, true);
  assert.deepEqual(s.state.saved, []);
  assert.equal(typeof s.state.prefs, "object");
  assert.doesNotThrow(() => s.sections());
});

test("restore is all or nothing", () => {
  const before = {
    [ROSTER_KEY]: JSON.stringify([{ id: "a|Ari|6-8", alias: "Ari", section: "a", band: "6-8" }]),
    [STATE_KEY]: JSON.stringify({ schemaVersion: 2, saved: ["think-pair-share"] }),
  };
  for (const bad of [
    { format: BACKUP_FORMAT, version: 1, site: { [ROSTER_KEY]: "[]" } },
    {
      format: BACKUP_FORMAT,
      version: 1,
      strategies: { schemaVersion: SCHEMA_VERSION + 1 },
      site: { [ROSTER_KEY]: "[]" },
    },
    {
      format: BACKUP_FORMAT,
      version: 1,
      strategies: { schemaVersion: 2 },
      site: { [ROSTER_KEY]: "{broken" },
    },
  ]) {
    const ls = memStorage(before);
    const s = createStore(ls);
    assert.equal(s.restore(bad).ok, false);
    assert.equal(ls.getItem(ROSTER_KEY), before[ROSTER_KEY], "roster untouched");
    assert.deepEqual(s.state.saved, ["think-pair-share"], "studio data untouched");
  }
});

test("share links carry no class data or notes", async () => {
  const { sharePayload } = await import("../../lp/assets/strategies/pages/pln-lesson.js");
  const p = sharePayload({
    inputs: { section: "P2", date: TODAY, level: 2, topic: "Ecosystems" },
    steps: [
      {
        id: "s1",
        minutes: 5,
        strategy: "think-pair-share",
        notes: "Ari needs help",
        reasons: [
          { key: "ss.why.newcomer", params: { n: 3 } },
          { key: "ss.why.tier.high", params: {} },
          { key: "ss.why.phase", params: { phase: "x" } },
        ],
      },
    ],
  });
  const text = JSON.stringify(p);
  for (const bad of ["P2", TODAY, "Ari", "newcomer", "tier", '"level"'])
    assert.ok(!text.includes(bad), bad);
  assert.equal(p.steps[0].reasons.length, 1);
});
