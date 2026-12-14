// Data sources (multi-source library): profiling messy files, linking to the roster without silent merges, the
// cross-source maths against independently computed values (scipy 1.x: spearmanr, pearsonr, zscore, rankdata and
// hand-checked Holm / Benjamini-Hochberg), no imputation, persistence through the Studio's own store, and the
// sample sources. No browser.
import assert from "node:assert/strict";
import test from "node:test";
import { cleanRows, tableToRows } from "../access-teacher/predictive/cd-core.js";
import { demoClass } from "../access-teacher/predictive/demo.js";
import { parseTable } from "../access-teacher/predictive/import.js";
import {
  accessVariables,
  alignedPairs,
  allVariables,
  benjaminiHochberg,
  concordance,
  correlationMatrix,
  corrFromPairs,
  coverage,
  fisherInterval,
  harmonize,
  holm,
  mergedTable,
  percentiles,
  sourceVariables,
  toCsv,
  zScores,
} from "../access-teacher/predictive/ms-analysis.js";
import {
  acceptSuggested,
  linkSource,
  nameRelation,
  normName,
  resolveEntry,
} from "../access-teacher/predictive/ms-link.js";
import {
  cellNumber,
  describeMapping,
  parseDateCell,
  parseDateColumn,
  profileTable,
  setRole,
} from "../access-teacher/predictive/ms-profile.js";
import {
  cleanSource,
  loadSources,
  newSource,
  reimport,
  sampleSources,
  saveSources,
} from "../access-teacher/predictive/ms-store.js";
import {
  BACKUP_KEYS,
  clearAllLocalData,
  KEYS,
  makeBackup,
  restoreBackup,
} from "../access-teacher/predictive/store.js";

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const rowsOf = (text) => cleanRows(tableToRows(parseTable(text)));
const mem = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
};
globalThis.localStorage = mem();
globalThis.sessionStorage = mem();

const X = [12, 15, 11, 18, 20, 14, 9, 17, 16, 13];
const Y = [55, 60, 48, 75, 80, 52, 40, 70, 66, 58];
const Z = [3, 3, 2, 4, 5, 3, 1, 4, 4, 2];
const mkVar = (key, vals, kind = "scale", sourceId = key) => ({
  key,
  sourceId,
  sourceName: sourceId,
  label: key,
  kind,
  scaleMin: null,
  scaleMax: null,
  values: new Map(vals.map((v, i) => [`s${i}`, v])),
  series: new Map(),
});

test("Spearman, Pearson and intervals match scipy", () => {
  const xy = corrFromPairs(X, Y, { intervalX: true, intervalY: true });
  near(xy.spearman.r, 0.9636363636363635);
  near(xy.spearman.p, 7.32097480952992e-6, 1e-9);
  near(xy.spearman.lo, 0.8430992209236774);
  near(xy.spearman.hi, 0.9919754612239332);
  near(xy.pearson.r, 0.97270459151571);
  near(xy.pearson.p, 2.349847884487536e-6, 1e-9);
  near(xy.pearson.lo, 0.8852271630481168);
  near(xy.pearson.hi, 0.9937303099918748);
  assert.equal(xy.n, 10);
  assert.equal(xy.small, false);
});
test("an ordinal variable gets Spearman only, with ties handled", () => {
  const xz = corrFromPairs(X, Z, { intervalX: true, intervalY: false });
  near(xz.spearman.r, 0.9411799699418469);
  near(xz.spearman.lo, 0.7554745223872823);
  near(xz.spearman.hi, 0.9869031757299552);
  assert.equal(xz.pearson, undefined);
});
test("too few students or no spread gives a reason, never a number", () => {
  assert.match(corrFromPairs([1, 2, 3], [2, 3, 4]).reason, /At least 4/);
  assert.match(corrFromPairs([1, 2, 3, 4, 5], [7, 7, 7, 7, 7]).reason, /no variation/);
  assert.equal(corrFromPairs([1, 2, 3, 4, 5], [2, 1, 4, 3, 5]).small, true);
  assert.equal(fisherInterval(0.5, 3), null);
});
test("z-scores and percentiles match scipy; levels refuse z", () => {
  const zs = zScores(mkVar("x", X));
  const ref = [
    -0.7407971974871922, 0.14815943949743846, -1.037116076482069, 1.037116076482069,
    1.629753834471823, -0.14815943949743846, -1.629753834471823, 0.7407971974871922,
    0.44447831849231534, -0.44447831849231534,
  ];
  ref.forEach((r, i) => near(zs.get(`s${i}`), r, 1e-12));
  const ord = mkVar("z", Z, "ordinal");
  assert.equal(zScores(ord).size, 0);
  const pc = percentiles(ord);
  [45, 45, 20, 75, 95, 45, 5, 75, 75, 20].forEach((r, i) => near(pc.get(`s${i}`), r, 1e-9));
  const h = harmonize([mkVar("x", X), ord], "z");
  assert.equal(h.used.length, 1);
  assert.match(h.skipped[0].reason, /not equal steps/);
  assert.equal(harmonize([mkVar("x", X), ord], "percentile").used.length, 2);
  assert.equal(zScores(mkVar("flat", [5, 5, 5, 5])).size, 0);
});
test("Holm and Benjamini-Hochberg adjustments", () => {
  const ps = [0.01, 0.04, 0.03, 0.2, 0.5];
  holm(ps).forEach((v, i) => near(v, [0.05, 0.12, 0.12, 0.4, 0.5][i], 1e-12));
  benjaminiHochberg(ps).forEach((v, i) =>
    near(v, [0.05, 0.06666666666666667, 0.06666666666666667, 0.25, 0.5][i], 1e-12),
  );
});
test("the matrix adjusts only across sources and uses only students who have both", () => {
  const a = mkVar("a1", X, "scale", "A");
  const a2 = mkVar("a2", Y, "scale", "A");
  const b = mkVar(
    "b1",
    Z.map((v, i) => (i === 3 ? null : v)).filter((v) => v !== null),
    "ordinal",
    "B",
  );
  // b has 9 values: student s3 is missing, never replaced with a number
  b.values = new Map([...mkVar("b", Z, "ordinal").values].filter(([k]) => k !== "s3"));
  const m = correlationMatrix([a, a2, b]);
  assert.equal(m.pairs.length, 3);
  assert.equal(m.familySize, 2);
  const within = m.pairs.find((p) => !p.cross);
  assert.equal(within.spearman.pHolm, undefined);
  const cross = m.pairs.filter((p) => p.cross);
  assert.ok(
    cross.every(
      (p) =>
        p.n === 9 && p.spearman.pHolm >= p.spearman.p && p.spearman.pBH <= p.spearman.pHolm + 1e-12,
    ),
  );
  assert.ok(cross.every((p) => p.pearson === undefined));
});

/* ---------- profile ---------- */

const MESSY =
  "﻿Student Name,Test Date,Score %,Level,Notes,Class\r\n" +
  '"Okafor, Amara",09/12/2023,85%,3,"on time, calm",A\r\n' +
  "Bao Nguyen,2023-09-14,72%,2,,A\r\n" +
  "Camila Reyes,Sep 15 2023,N/A,4,late,B\r\n" +
  "Camila Reyes,10/02/2023,90 %,4,,B\r\n" +
  "Dmitri Volkov,9/13/2023,absent,1,,B\r\n" +
  "Esra Yilmaz,2023-09-18,,3,,A\r\n";
test("profile reads a messy file: BOM, quoted commas, percent signs, two date formats, blanks, absent and N/A", () => {
  const rows = rowsOf(MESSY);
  assert.equal(rows.length, 6);
  assert.equal(rows[0]["Student Name"], "Okafor, Amara");
  const p = profileTable(rows);
  assert.equal(p.roles["Student Name"], "name");
  assert.equal(p.roles["Test Date"], "date");
  assert.equal(p.roles["Score %"], "percent");
  assert.equal(p.roles.Level, "ordinal");
  assert.equal(p.roles.Class, "category");
  const sc = p.columns.find((c) => c.name === "Score %");
  assert.equal(sc.present, 3);
  assert.equal(sc.missing.blank, 1);
  assert.equal(sc.missing.token, 2);
  assert.equal(sc.missing.tokens.absent, 1);
  assert.ok(p.columns.find((c) => c.name === "Test Date").dateFormats.length >= 2);
  assert.ok(p.repeats >= 1);
  assert.ok(describeMapping(p).some((s) => s.includes("Student name")));
  assert.ok(p.confidence["Student Name"] >= 0.85);
});
test("cell and date parsing", () => {
  assert.equal(cellNumber("85%"), 85);
  assert.equal(cellNumber("1,200"), 1200);
  assert.equal(cellNumber("17/20"), 85);
  assert.equal(cellNumber("0"), 0);
  for (const bad of ["absent", "N/A", "", "n/a", "-", "abc", "Level 3", "12a"])
    assert.equal(cellNumber(bad), null, bad);
  assert.equal(parseDateCell("9/13/2023").iso, "2023-09-13");
  assert.equal(parseDateCell("13/9/2023", true).iso, "2023-09-13");
  assert.equal(parseDateCell("Sep 15, 2023").iso, "2023-09-15");
  assert.equal(parseDateCell("2/30/2024"), null);
  const col = parseDateColumn(["13/09/2023", "02/10/2023"]);
  assert.equal(col.dayFirst, true);
  assert.deepEqual(col.dates, ["2023-09-13", "2023-10-02"]);
  assert.equal(parseDateColumn(["03/04/2025", "05/06/2025"]).ambiguous, true);
});
test("a file with no student column, a constant column and exact repeats is called out", () => {
  const p = profileTable(rowsOf("Score,Form\n80,A\n80,A\n90,A\n"));
  assert.ok(p.notes.some((n) => /No student ID or name/.test(n)));
  assert.equal(p.roles.Form, "ignore");
  assert.ok(p.notes.some((n) => /exact repeats/.test(n)));
  const roles = setRole({ A: "id", B: "ignore" }, "B", "id");
  assert.deepEqual(roles, { A: "ignore", B: "id" });
});
test("first + last name columns and an ID-only file", () => {
  const p = profileTable(
    rowsOf(
      "Student ID,First Name,Last Name,Minutes\n1001,Ana,Lopez,40\n1002,Ben,Cho,55\n1003,Cy,Diaz,30\n",
    ),
  );
  assert.equal(p.roles["Student ID"], "id");
  assert.equal(p.roles["First Name"], "first");
  assert.equal(p.roles["Last Name"], "last");
  assert.equal(p.roles.Minutes, "scale");
});

/* ---------- link ---------- */

const ROSTER = [
  { id: "r1", name: "Amara Okafor" },
  { id: "r2", name: "Bao Nguyen" },
  { id: "r3", name: "Camila Reyes" },
  { id: "r4", name: "Sam Lee" },
  { id: "r5", name: "Sam Lee" },
  { id: "r6", name: "Dmitri Volkov", sid: "4406" },
];
const src = (text, extra = {}) => {
  const rows = rowsOf(text);
  return { id: "s", name: "S", rows, roles: profileTable(rows).roles, links: {}, ...extra };
};
test("names are normalized: accents, case, spacing, 'Last, First'", () => {
  assert.equal(normName("  OKAFOR,  Amara "), "amara okafor");
  assert.equal(normName("José"), "jose");
  assert.equal(normName("Amara  Okafor"), normName("amara okafor"));
  assert.equal(nameRelation("dmitri v", "dmitri volkov"), "part");
  assert.equal(nameRelation("amra okafor", "amara okafor"), "typo");
  assert.equal(nameRelation("bao", "camila"), null);
  assert.equal(nameRelation("dmitri k", "kalani"), null); // an initial alone never links to a different first name
  assert.equal(nameRelation("k", "kalani"), null);
});
test("linking: exact, normalized, duplicate roster names, partial, unmatched, no merge", () => {
  const s = src(
    'Student Name,Score\n"Okafor, Amara",80\nBAO NGUYEN ,70\nSam Lee,60\nCamila Reyes,90\nCamila  Reyes,85\nDmitri V.,50\nZane Q,40\nAmra Okafor,55\n,12\n',
  );
  const { entries, summary, rowStudent } = linkSource(s, ROSTER);
  const by = (label) => entries.find((e) => e.label === label || e.name === label);
  assert.equal(by("Okafor, Amara").status, "matched");
  assert.equal(by("BAO NGUYEN").studentId, "r2");
  assert.equal(by("Sam Lee").status, "ambiguous");
  assert.equal(by("Sam Lee").candidates.length, 2);
  assert.equal(by("Dmitri V.").status, "possible");
  assert.equal(by("Zane Q").status, "unmatched");
  assert.equal(by("Amra Okafor").status, "possible");
  // two spellings of the same name collapse to one person; both rows go to one student
  assert.equal(entries.filter((e) => e.studentId === "r3").length, 1);
  assert.equal(summary.unidentifiedRows, 1);
  // "Okafor, Amara" (matched) and "Amra Okafor" (possible, same student) are never merged automatically
  assert.ok(![...rowStudent.values()].includes(undefined));
  assert.equal(by("Amra Okafor").studentId, null);
  assert.equal(summary.matched, 3);
  assert.equal(summary.needsReview, 3);
  near(summary.rate, 3 / 7);
});
test("teacher decisions, accept suggested, and two entries for one student", () => {
  const s = src("Student Name,Score\nDmitri V.,50\nSam Lee,60\n");
  let r = linkSource(s, ROSTER);
  const dm = r.entries.find((e) => e.label === "Dmitri V.");
  const acc = acceptSuggested(s.links, r.entries);
  assert.equal(acc.count, 1);
  r = linkSource({ ...s, links: acc.links }, ROSTER);
  assert.equal(r.entries.find((e) => e.key === dm.key).via, "teacher");
  const sam = r.entries.find((e) => e.label === "Sam Lee");
  r = linkSource({ ...s, links: resolveEntry(acc.links, sam.key, "r5") }, ROSTER);
  assert.equal(r.entries.find((e) => e.label === "Sam Lee").studentId, "r5");
  assert.equal(
    linkSource({ ...s, links: resolveEntry(s.links, sam.key, "skip") }, ROSTER).entries.find(
      (e) => e.label === "Sam Lee",
    ).status,
    "skipped",
  );
  // "Bao Nguyen" and "Bao Nguyen " with different IDs both match r2: neither is linked silently
  const two = linkSource(
    src("Student ID,Student Name,Score\nA1,Bao Nguyen,70\nB2,Bao Nguyen,71\n"),
    ROSTER,
  );
  assert.ok(two.entries.every((e) => e.status === "ambiguous" && e.studentId === null));
});
test("ID matching: exact, conflicting name, missing ID falls back to name", () => {
  const s = src(
    "Student ID,Student Name,Score\n4406,Dmitri Volkov,50\n4406 ,Dmitri Volkov,51\n,Bao Nguyen,70\n9999,Nobody Here,10\n",
  );
  const { entries } = linkSource(s, ROSTER);
  assert.equal(entries.find((e) => e.key === "id:4406").via, "id");
  assert.equal(entries.find((e) => e.label === "Bao Nguyen").via, "name");
  assert.equal(entries.find((e) => e.id === "9999").status, "unmatched");
  const clash = linkSource(
    src("Student ID,Student Name,Score\n4406,Priya Shah,50\n9999,Nobody Here,1\n"),
    ROSTER,
  );
  assert.equal(clash.entries[0].status, "conflict");
  assert.equal(clash.entries[0].studentId, null);
  assert.equal(acceptSuggested({}, clash.entries).count, 1);
});

/* ---------- analysis on linked data ---------- */

test("variables never impute: blanks, absent and N/A stay out, zero stays in", () => {
  const s = newSource({
    name: "Quiz",
    type: "Quiz",
    rows: rowsOf(
      "Student Name,Quiz %\nAmara Okafor,0%\nBao Nguyen,absent\nCamila Reyes,\nDmitri Volkov,N/A\nSam Lee,50%\n",
    ),
  });
  const linked = linkSource(s, ROSTER);
  const [v] = sourceVariables(s, linked);
  assert.equal(v.kind, "percent");
  assert.equal(v.values.get("r1"), 0);
  assert.equal(v.values.has("r2"), false);
  assert.equal(v.values.has("r3"), false);
  assert.equal(v.values.has("r6"), false);
  assert.equal(v.values.size, 1);
});
test("latest by date beats file order; mean otherwise; a change variable needs dates", () => {
  const s = newSource({
    name: "Bench",
    rows: rowsOf(
      "Student Name,Date,RIT\nAmara Okafor,1/16/2024,210\nAmara Okafor,2023-09-12,200\nBao Nguyen,2023-09-12,190\nBao Nguyen,2024-01-16,205\nCamila Reyes,2023-09-12,180\nCamila Reyes,2024-01-16,200\nDmitri Volkov,2023-09-12,170\nDmitri Volkov,2024-01-16,178\nSam Lee,2023-09-12,150\n",
    ),
  });
  const vars = sourceVariables(
    s,
    linkSource(
      s,
      ROSTER.filter((x) => x.id !== "r4"),
    ),
  );
  const rit = vars.find((v) => v.col === "RIT");
  assert.equal(rit.values.get("r1"), 210);
  const ch = vars.find((v) => v.derived === "change");
  assert.equal(ch.values.get("r1"), 10);
  assert.equal(ch.values.get("r2"), 15);
  assert.equal(ch.values.has("r5"), false);
  const m = { ...s, agg: "mean" };
  assert.equal(
    sourceVariables(m, linkSource(m, ROSTER))
      .find((v) => v.col === "RIT")
      .values.get("r1"),
    205,
  );
});
test("time alignment pairs nearest dates inside the window only", () => {
  const mk = (key, pts) => ({ ...mkVar(key, []), series: new Map(Object.entries(pts)) });
  const a = mk("a", {
    s1: [{ date: "2024-01-10", value: 1 }],
    s2: [{ date: "2024-01-10", value: 2 }],
    s3: [{ date: "2024-01-10", value: 3 }],
  });
  const b = mk("b", {
    s1: [
      { date: "2024-01-20", value: 10 },
      { date: "2023-09-01", value: 5 },
    ],
    s2: [{ date: "2024-06-01", value: 20 }],
    s3: [{ date: "2024-01-09", value: 30 }],
  });
  const r = alignedPairs(a, b, 45);
  assert.deepEqual(r.ids, ["s1", "s3"]);
  assert.deepEqual(r.ys, [10, 30]);
  assert.deepEqual(r.gaps, [10, 1]);
});
test("concordance flags large percentile gaps within the students who have both", () => {
  const a = mkVar("a", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const b = mkVar(
    "b",
    [1, 2, 3, 4, 5, 6, 7, 8, 10, 9].map((v, i) => (i === 9 ? 1 : v)),
  );
  const c = concordance(a, b, { gap: 40 });
  assert.equal(c.n, 10);
  assert.ok(c.flagged.some((f) => f.sid === "s9" && f.direction === "a-higher"));
  assert.equal(concordance(mkVar("a", [1, 2]), mkVar("b", [1, 2])).flagged.length, 0);
});
test("coverage counts students per source and in all sources", () => {
  const s = newSource({
    name: "Quiz",
    rows: rowsOf("Student Name,Quiz %\nAmara Okafor,80%\nBao Nguyen,70%\n"),
  });
  const vars = sourceVariables(s, linkSource(s, ROSTER));
  const c = coverage({ roster: ROSTER, vars, sources: [s] });
  assert.equal(c.bySource[0].students, 2);
  assert.equal(c.total, 6);
  assert.equal(c.inAll, 2);
  assert.equal(c.rows.find((r) => r.id === "r3").cells[0].present, 0);
});
test("merged table leaves blanks blank; CSV guards formula text and quotes commas", () => {
  const vars = [mkVar("q", [5, 6])];
  const t = mergedTable(
    [
      { id: "s0", name: "=Evil, Name", section: "A" },
      { id: "s9", name: "Normal", section: "" },
    ],
    vars,
  );
  assert.equal(t.rows[1][2], "");
  const csv = toCsv(t);
  assert.ok(csv.includes('"\'=Evil, Name"'));
  assert.equal(csv.split("\r\n").length, 3);
  assert.ok(toCsv({ headers: ["a"], rows: [[-5], ["-x"]] }).includes("-5\r\n'-x"));
});

/* ---------- sample sources, store, backup ---------- */

test("sample sources are deterministic, fictional and link as designed", () => {
  const st = demoClass();
  const a = sampleSources(st);
  assert.deepEqual(JSON.stringify(a), JSON.stringify(sampleSources(st)));
  assert.equal(a.length, 3);
  assert.ok(a.every((x) => x.sample));
  const bench = linkSource(a[0], st).summary;
  assert.equal(bench.possible, 1);
  assert.equal(bench.unmatched, 1);
  assert.equal(bench.matched, 11);
  assert.equal(linkSource(a[2], st).summary.matched, 12);
  const linkedById = new Map(a.map((x) => [x.id, linkSource(x, st)]));
  const vars = allVariables({ sources: a, linkedById, students: st });
  assert.ok(vars.some((v) => v.sourceId === "access"));
  assert.ok(accessVariables(st).every((v) => v.kind !== "scale" || v.values.size > 0));
  const m = correlationMatrix(vars);
  assert.ok(m.familySize > 3);
  assert.ok(
    m.pairs.filter((p) => p.cross && p.spearman).every((p) => p.spearman.pHolm >= p.spearman.p),
  );
});
test("sources persist through the Studio store, per mode, and are covered by backup and delete-everything", () => {
  assert.ok(BACKUP_KEYS.includes(KEYS.sources));
  const s = newSource({
    name: "Grades",
    type: "Grades",
    fileName: "g.csv",
    rows: rowsOf("Student Name,Grade\nAmara Okafor,88\nBao Nguyen,92\n"),
  });
  assert.equal(saveSources("real", [s]).ok, true);
  assert.equal(loadSources("real").length, 1);
  assert.equal(loadSources("real")[0].name, "Grades");
  assert.equal(loadSources("demo", demoClass()).length, 3); // untouched sample library is generated
  saveSources("demo", []);
  assert.equal(loadSources("demo", demoClass()).length, 0);
  const backup = makeBackup();
  assert.ok(KEYS.sources in backup.keys);
  clearAllLocalData();
  assert.equal(loadSources("real").length, 0);
  assert.equal(restoreBackup(backup).ok, true);
  assert.equal(loadSources("real")[0].name, "Grades");
  clearAllLocalData();
});
test("store input is sanitized and limits are reported", () => {
  const c = cleanSource({
    id: "x",
    name: "  ",
    type: "Nope",
    rows: [{ A: "1", B: { evil: 1 } }],
    roles: { A: "scale", B: "wizard" },
    links: { k: "r1", j: 5 },
  });
  assert.equal(c.name, "Untitled source");
  assert.equal(c.type, "Other");
  assert.equal(c.roles.B, "ignore");
  assert.deepEqual(c.links, { k: "r1" });
  assert.equal(cleanSource({ rows: "no" }), null);
  const many = Array.from({ length: 13 }, (_, i) =>
    newSource({ name: `s${i}`, rows: rowsOf("Student Name,Score\nA,1\n") }),
  );
  assert.equal(saveSources("real", many).ok, false);
});
test("re-import keeps name, type, year, id and the teacher's decisions", () => {
  const s = {
    ...newSource({
      name: "Bench",
      type: "Benchmark",
      year: "2023-24",
      rows: rowsOf("Student Name,Score\nA,1\n"),
    }),
    links: { "name:a": "r1" },
  };
  const r = reimport(s, rowsOf("Student Name,Score,Extra\nA,2,x\n"), "new.csv");
  assert.equal(r.id, s.id);
  assert.equal(r.name, "Bench");
  assert.equal(r.type, "Benchmark");
  assert.deepEqual(r.links, s.links);
  assert.equal(r.fileName, "new.csv");
  assert.equal(r.rows[0].Extra, "x");
});
