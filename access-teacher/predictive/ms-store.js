// Data sources: the library of datasets a teacher brought in beyond WIDA ACCESS. One key in the Studio's own store
// (store.js KEYS.sources), written through the same read/write so session-only mode, backup, restore and
// delete-everything all cover it. Shape: { v: 1, real: Source[], demo: Source[] | null }. `demo: null` means the
// sample sources have not been touched yet and are generated fresh from the sample class (fictional, deterministic).
//
//   Source = { id, name, type, year, fileName, importedAt, headers[], rows[], roles{col->role}, agg, links{key->studentId|"skip"} }
import { rng } from "../../access-practice-lab/src/predict/stats.js";
import { newId, recordsOf } from "./records.js";
import { ROLES, profileTable } from "./ms-profile.js";
import { KEYS, read, write } from "./store.js";

export const SOURCE_TYPES = Object.freeze([
  "Benchmark",
  "Unit test",
  "Quiz",
  "Attendance",
  "Grades",
  "Reading level",
  "Behavior or engagement",
  "Practice results",
  "Other",
]);
export const MAX_SOURCES = 12;
export const MAX_ROWS = 5000;
export const MAX_COLUMNS = 60;
const MAX_BYTES = 3_000_000;
const AGGS = ["latest", "mean", "first"];

const str = (v, max = 120) => String(v ?? "").slice(0, max);
/** A stored source that is safe to use: unknown roles, types and rule names fall back to defaults. */
export function cleanSource(raw) {
  if (
    !raw ||
    typeof raw !== "object" ||
    !Array.isArray(raw.rows) ||
    !raw.roles ||
    typeof raw.roles !== "object"
  )
    return null;
  const headers = (Array.isArray(raw.headers) ? raw.headers : Object.keys(raw.rows[0] || {}))
    .slice(0, MAX_COLUMNS)
    .map((x) => str(x, 200));
  const roles = Object.fromEntries(
    headers.map((c) => [c, ROLES[raw.roles[c]] ? raw.roles[c] : "ignore"]),
  );
  const rows = raw.rows
    .slice(0, MAX_ROWS)
    .filter((r) => r && typeof r === "object")
    .map((r) => Object.fromEntries(headers.map((c) => [c, str(r[c], 300)])));
  const links = {};
  for (const [k, v] of Object.entries(raw.links && typeof raw.links === "object" ? raw.links : {}))
    if (typeof v === "string") links[str(k, 200)] = str(v, 200);
  return {
    id: str(raw.id || newId("src"), 80),
    name: str(raw.name, 80).trim() || "Untitled source",
    type: SOURCE_TYPES.includes(raw.type) ? raw.type : "Other",
    year: str(raw.year, 12),
    fileName: str(raw.fileName, 120),
    importedAt: str(raw.importedAt, 40),
    sample: Boolean(raw.sample),
    headers,
    rows,
    roles,
    agg: AGGS.includes(raw.agg) ? raw.agg : undefined,
    links,
  };
}

const slot = (mode) => (mode === "demo" ? "demo" : "real");
const load = () => {
  const saved = read(KEYS.sources, null);
  return saved && saved.v === 1 && typeof saved === "object"
    ? saved
    : { v: 1, real: [], demo: null };
};

/** The library for a mode. In the sample class an untouched library is the generated sample sources. */
export function loadSources(mode, students = []) {
  const saved = load()[slot(mode)];
  if (Array.isArray(saved)) return saved.map(cleanSource).filter(Boolean);
  return mode === "demo" ? sampleSources(students) : [];
}
/** Save the library for a mode. Returns { ok, reason? }: a full browser store is reported, never ignored. */
export function saveSources(mode, sources) {
  if (sources.length > MAX_SOURCES)
    return {
      ok: false,
      reason: `The library holds up to ${MAX_SOURCES} sources. Remove one first.`,
    };
  const next = { ...load(), v: 1, [slot(mode)]: sources };
  if (JSON.stringify(next).length > MAX_BYTES)
    return {
      ok: false,
      reason:
        "These sources are too large to keep on this device. Remove one or import fewer columns.",
    };
  return write(KEYS.sources, next)
    ? { ok: true }
    : {
        ok: false,
        reason: "This browser could not save the sources (storage may be full or blocked).",
      };
}
/** Forget the saved sample sources so the generated ones come back. */
export const resetSample = () => write(KEYS.sources, { ...load(), v: 1, demo: null });

/** A new source from rows read by cd-import.js. Roles come from the profile unless given. */
export function newSource({
  name,
  type = "Other",
  year = "",
  fileName = "",
  rows,
  roles = null,
  agg = undefined,
  sample = false,
}) {
  const profile = profileTable(rows);
  return cleanSource({
    id: newId("src"),
    name: name || fileName.replace(/\.[^.]+$/, "") || "New source",
    type,
    year,
    fileName,
    importedAt: new Date().toISOString().slice(0, 10),
    sample,
    headers: profile.headers,
    rows,
    roles: roles || profile.roles,
    agg,
    links: {},
  });
}
/** Replace a source's rows (re-import) and keep its name, type, year and the teacher's link decisions. */
export function reimport(source, rows, fileName) {
  const fresh = newSource({
    name: source.name,
    type: source.type,
    year: source.year,
    fileName,
    rows,
  });
  const roles = Object.fromEntries(
    fresh.headers.map((c) => [c, source.roles[c] ?? fresh.roles[c]]),
  );
  return { ...fresh, id: source.id, roles, agg: source.agg, links: source.links, sample: false };
}

/* ---------- sample sources (fictional, deterministic) ---------- */

const pad = (n) => String(n).padStart(2, "0");
/**
 * Three fictional sources for the sample class: a benchmark with two dated tests per student in two date formats and
 * three name quirks, a unit-test percent file with blanks and "absent", and an attendance file that has IDs only.
 * Scores track each student's ACCESS level loosely and then add noise, so the comparisons have something to show.
 */
export function sampleSources(students) {
  if (!students.length) return [];
  const rand = rng(20261213);
  const level = (st) =>
    recordsOf(st)
      .filter((r) => r.assessmentType === "ACCESS")
      .at(-1)?.composites?.Overall?.level ?? 3;
  const base = students.map((st) => level(st));
  const mean = base.reduce((a, b) => a + b, 0) / base.length;
  const spread = Math.sqrt(base.reduce((a, b) => a + (b - mean) ** 2, 0) / base.length) || 1;
  const nameFor = (st, i) =>
    i === 1 ? `${st.name.toLowerCase()} ` : i === 3 ? `${st.name} K.` : st.name;
  const bench = [];
  students.forEach((st, i) => {
    const z = (base[i] - mean) / spread;
    const read1 = Math.round(196 + 12 * z + 5 * rand.normal());
    const math1 = Math.round(200 + 6 * z + 9 * rand.normal());
    bench.push({
      "Student Name": nameFor(st, i),
      "Test Date": `2023-09-${pad(12 + (i % 3))}`,
      "Reading RIT": String(read1),
      "Math RIT": String(math1),
    });
    bench.push({
      "Student Name": nameFor(st, i),
      "Test Date": `1/${16 + (i % 3)}/2024`,
      "Reading RIT": String(read1 + Math.round(7 + 3 * rand.normal() + 1.5 * z)),
      "Math RIT": String(math1 + Math.round(8 + 4 * rand.normal())),
    });
  });
  bench.push({
    "Student Name": "Zane Whitlock",
    "Test Date": "2024-01-16",
    "Reading RIT": "201",
    "Math RIT": "207",
  });

  const unit = students.map((st, i) => {
    const z = (base[i] - mean) / spread;
    const pct = Math.max(25, Math.min(100, Math.round(70 + 10 * z + 8 * rand.normal())));
    return {
      "Student Name": st.name.toUpperCase(),
      "Unit 3 Test Date": `Feb ${2 + (i % 4)}, 2024`,
      "Unit 3 Test %": i === 5 ? "absent" : i === 9 ? "" : `${pct}%`,
    };
  });
  const attendance = students.map((st, i) => {
    const enrolled = 112;
    const present = Math.max(
      70,
      Math.min(enrolled, Math.round(104 + 3 * ((base[i] - mean) / spread) + 4 * rand.normal())),
    );
    return {
      "Student ID": st.id,
      "Days Present": i === 7 ? "N/A" : String(present),
      "Days Enrolled": String(enrolled),
      "Attendance %": i === 7 ? "N/A" : `${((100 * present) / enrolled).toFixed(1)}%`,
    };
  });
  const mk = (name, type, fileName, rows, ignore = []) => {
    const s = newSource({ name, type, year: "2023-24", fileName, rows, sample: true });
    for (const c of ignore) s.roles[c] = "ignore";
    return { ...s, id: `sample-${fileName.replace(/\W+/g, "-")}` };
  };
  return [
    mk("Sample benchmark (fall and winter)", "Benchmark", "sample-benchmark.csv", bench),
    mk("Sample unit 3 test", "Unit test", "sample-unit-test.csv", unit),
    mk("Sample attendance", "Attendance", "sample-attendance.csv", attendance, ["Days Present"]),
  ];
}
