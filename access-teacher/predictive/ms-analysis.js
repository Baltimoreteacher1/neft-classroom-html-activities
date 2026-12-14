// Data sources, step 3: pure analysis across sources. No DOM, storage or network.
//   variables   one per score column (plus a "change over time" variable where dates allow), per student
//   harmonize   z-score or percentile so different scales can sit on one chart
//   correlate   Spearman (primary, rank-only) and Pearson (interval data only) with n and a Fisher interval
//   concordance students whose standing differs a lot between two variables
//   coverage    which students have which sources
// Levels are ordinal: they only ever enter rank methods. Missing values stay missing: nothing is imputed, and a pair
// of variables uses only the students who have both. Cross-source results are exploratory.
import { normalInv } from "../../access-practice-lab/src/predict/stats.js";
import { ranks, spearman } from "./lab-stats.js";
import { cellNumber, dayNumber, NUMERIC_ROLES, parseDateColumn } from "./ms-profile.js";
import { recordsOf } from "./records.js";
import { descriptive, finite, tCdf } from "./stat-core.js";

export const ACCESS_SOURCE_ID = "access";
export const SMALL_N = 10;
export const MIN_N = 4;
const INTERVAL = new Set(["scale", "percent"]);
export const isInterval = (v) => INTERVAL.has(v.kind);
/** Label that says which source a variable comes from (ACCESS labels already say so). */
export const fullLabel = (v) => (v.sourceId === ACCESS_SOURCE_ID ? v.label : `${v.sourceName}: ${v.label}`);

/** How several rows for one student become one value. Ordinal columns use the median, never a mean of levels. */
export const AGGREGATES = Object.freeze({
  latest: "Latest (by date, else last row)",
  mean: "Average of the rows",
  first: "First",
});

function aggregate(series, agg, kind) {
  if (!series.length) return null;
  const ordered = series.some((p) => p.date)
    ? [...series].sort(
        (a, b) => (a.date || "9999").localeCompare(b.date || "9999") || a.order - b.order,
      )
    : [...series].sort((a, b) => a.order - b.order);
  if (agg === "first") return ordered[0].value;
  if (agg === "mean") {
    const xs = ordered.map((p) => p.value).sort((a, b) => a - b);
    if (kind === "ordinal")
      return xs.length % 2
        ? xs[(xs.length - 1) / 2]
        : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2;
    return xs.reduce((a, b) => a + b, 0) / xs.length;
  }
  return ordered.at(-1).value;
}

/**
 * Variables from one source. `linked` is the result of linkSource(); only linked people contribute.
 * Returns an array of { key, sourceId, sourceName, col, label, kind, values: Map, series: Map, scaleMin, scaleMax }.
 */
export function sourceVariables(source, linked) {
  const roles = source.roles || {};
  const dateCol = Object.keys(roles).find((c) => roles[c] === "date");
  const rows = source.rows || [];
  const dates = dateCol ? parseDateColumn(rows.map((r) => r[dateCol])).dates : [];
  const agg = source.agg || (dateCol ? "latest" : "mean");
  const out = [];
  for (const col of Object.keys(roles).filter((c) => NUMERIC_ROLES.includes(roles[c]))) {
    const kind = roles[col];
    const series = new Map();
    rows.forEach((row, i) => {
      const sid = linked.rowStudent.get(i);
      const value = cellNumber(row[col]);
      if (!sid || value == null) return;
      if (!series.has(sid)) series.set(sid, []);
      series.get(sid).push({ value, date: dates[i] || null, order: i });
    });
    const base = {
      sourceId: source.id,
      sourceName: source.name,
      col,
      kind,
      scaleMin: kind === "percent" ? 0 : null,
      scaleMax: kind === "percent" ? 100 : null,
    };
    const values = new Map([...series].map(([sid, s]) => [sid, aggregate(s, agg, kind)]));
    out.push({
      ...base,
      key: `${source.id}::${col}`,
      label: col,
      values,
      series: new Map(
        [...series].map(([sid, s]) => [
          sid,
          s.filter((p) => p.date).sort((a, b) => a.date.localeCompare(b.date)),
        ]),
      ),
    });
    if (INTERVAL.has(kind)) {
      const change = new Map();
      for (const [sid, s] of series) {
        const dated = s.filter((p) => p.date).sort((a, b) => a.date.localeCompare(b.date));
        if (dated.length >= 2 && dated[0].date !== dated.at(-1).date)
          change.set(sid, dated.at(-1).value - dated[0].value);
      }
      if (change.size >= MIN_N)
        out.push({
          ...base,
          scaleMin: null,
          scaleMax: null,
          kind: "scale",
          key: `${source.id}::${col}::change`,
          label: `${col}: change (last minus first)`,
          derived: "change",
          values: change,
          series: new Map(),
        });
    }
  }
  return out;
}

/**
 * The ACCESS results already in the Studio as one more source. Levels are ordinal; a scale score is used only when
 * it was reported (never the illustrative composite); a change needs two reported scores on the same scale version.
 */
export function accessVariables(students) {
  const mk = (suffix, label, kind) => ({
    key: `${ACCESS_SOURCE_ID}::${suffix}`,
    sourceId: ACCESS_SOURCE_ID,
    sourceName: "WIDA ACCESS",
    col: suffix,
    label,
    kind,
    scaleMin: null,
    scaleMax: null,
    values: new Map(),
    series: new Map(),
  });
  const level = mk("level", "ACCESS overall level (latest)", "ordinal");
  const scale = mk("scale", "ACCESS overall scale score (latest, reported)", "scale");
  const change = {
    ...mk("change", "ACCESS overall scale change (latest minus previous)", "scale"),
    derived: "change",
  };
  for (const st of students) {
    const recs = recordsOf(st).filter(
      (r) => r.assessmentType === "ACCESS" || r.assessmentType === "KINDERGARTEN_ACCESS",
    );
    const lv = recs.filter((r) => finite(r.composites?.Overall?.level));
    if (lv.length) {
      level.values.set(st.id, lv.at(-1).composites.Overall.level);
      level.series.set(
        st.id,
        lv
          .filter((r) => r.administrationDate)
          .map((r) => ({ date: r.administrationDate, value: r.composites.Overall.level })),
      );
    }
    const sc = recs.filter((r) => finite(r.composites?.Overall?.scale));
    if (sc.length) {
      scale.values.set(st.id, sc.at(-1).composites.Overall.scale);
      scale.series.set(
        st.id,
        sc
          .filter((r) => r.administrationDate)
          .map((r) => ({ date: r.administrationDate, value: r.composites.Overall.scale })),
      );
      const last = sc.at(-1);
      const prev = sc
        .slice(0, -1)
        .filter((r) => r.scaleVersion === last.scaleVersion)
        .at(-1);
      if (prev)
        change.values.set(st.id, last.composites.Overall.scale - prev.composites.Overall.scale);
    }
  }
  return [level, scale, change].filter((v) => v.values.size);
}

/** Every variable: ACCESS first, then each source in library order. `linkedById` maps source id to its linkSource() result. */
export function allVariables({ sources, linkedById, students, includeAccess = true }) {
  return [
    ...(includeAccess ? accessVariables(students) : []),
    ...sources.flatMap((s) => sourceVariables(s, linkedById.get(s.id))),
  ];
}

/* ---------- descriptive stats and harmonization ---------- */

export const describeVar = (v) =>
  descriptive([...v.values.values()], {
    scaleMin: v.scaleMin,
    scaleMax: v.scaleMax,
    small: SMALL_N,
  });

/** Sample z-scores. Interval variables only; needs 3 or more students and some spread. Returns Map(student -> z). */
export function zScores(v) {
  if (!isInterval(v)) return new Map();
  const xs = [...v.values.values()];
  if (xs.length < 3) return new Map();
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
  if (!(sd > 0)) return new Map();
  return new Map([...v.values].map(([sid, x]) => [sid, (x - m) / sd]));
}
/** Mid-rank percentile 100 x (rank - 0.5) / n, ties sharing the mean rank. Works for ordinal data too. */
export function percentiles(v) {
  const ids = [...v.values.keys()];
  if (ids.length < 3) return new Map();
  const rk = ranks(ids.map((id) => v.values.get(id)));
  return new Map(ids.map((id, i) => [id, (100 * (rk[i] - 0.5)) / ids.length]));
}
/** Harmonize variables for one chart. method "z" skips ordinal variables (their gaps are not equal) and says so. */
export function harmonize(vars, method = "percentile") {
  const used = [];
  const skipped = [];
  for (const v of vars) {
    const map = method === "z" ? zScores(v) : percentiles(v);
    if (map.size) used.push({ ...v, harmonized: map, method });
    else
      skipped.push({
        key: v.key,
        label: v.label,
        reason:
          method === "z" && !isInterval(v)
            ? "Levels are ordered, not equal steps, so z-scores are not used. Use percentiles."
            : "Needs at least 3 students and some spread in the scores.",
      });
  }
  return { used, skipped, method };
}

/* ---------- correlation ---------- */

function pearsonR(x, y) {
  const n = x.length;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : null;
}
const strongestWord = (r) => {
  const a = Math.abs(r);
  return a < 0.2
    ? "very weak"
    : a < 0.4
      ? "weak"
      : a < 0.6
        ? "moderate"
        : a < 0.8
          ? "strong"
          : "very strong";
};
export const strength = strongestWord;

/** Two-sided p from a t approximation (r with n-2 degrees of freedom). Approximate for Spearman, especially for small n. */
function pValue(r, n) {
  if (Math.abs(r) >= 1) return 0;
  const t = Math.abs(r) * Math.sqrt((n - 2) / (1 - r * r));
  return Math.min(1, 2 * (1 - tCdf(t, n - 2)));
}
/** 95% interval by the Fisher z transform. Pearson: se 1/sqrt(n-3). Spearman: se sqrt(1.06/(n-3)) (Fieller, Hartley and Pearson). */
export function fisherInterval(r, n, { method = "pearson", level = 0.95 } = {}) {
  if (n < MIN_N || !finite(r)) return null;
  if (Math.abs(r) >= 1) return { lo: r, hi: r };
  const z = Math.atanh(r);
  const se = method === "spearman" ? Math.sqrt(1.06 / (n - 3)) : 1 / Math.sqrt(n - 3);
  const k = normalInv(1 - (1 - level) / 2);
  return { lo: Math.tanh(z - k * se), hi: Math.tanh(z + k * se) };
}

/** Correlation of two aligned arrays. Pearson only when both variables are interval. */
export function corrFromPairs(xs, ys, { intervalX = false, intervalY = false } = {}) {
  const n = xs.length;
  if (n < MIN_N)
    return {
      n,
      reason: `Only ${n} student${n === 1 ? "" : "s"} ${n === 1 ? "has" : "have"} both. At least ${MIN_N} are needed.`,
    };
  const rho = spearman(xs, ys);
  if (rho == null)
    return {
      n,
      reason:
        "One of the two has no variation across these students, so no correlation can be calculated.",
    };
  const out = {
    n,
    small: n < SMALL_N,
    spearman: {
      r: rho,
      ...fisherInterval(rho, n, { method: "spearman" }),
      p: pValue(rho, n),
      word: strongestWord(rho),
    },
  };
  if (intervalX && intervalY) {
    const r = pearsonR(xs, ys);
    if (r != null)
      out.pearson = { r, ...fisherInterval(r, n), p: pValue(r, n), word: strongestWord(r) };
  }
  return out;
}

/** Students who have both variables, as parallel arrays. */
export function pairsFromValues(a, b) {
  const ids = [...a.values.keys()].filter((id) => b.values.has(id));
  return { ids, xs: ids.map((id) => a.values.get(id)), ys: ids.map((id) => b.values.get(id)) };
}
/** Pair each student's score in `a` with their nearest-in-time score in `b`, within `windowDays`. Needs dates on both. */
export function alignedPairs(a, b, windowDays = 45) {
  const ids = [];
  const xs = [];
  const ys = [];
  const gaps = [];
  for (const [sid, sa] of a.series) {
    const sb = b.series.get(sid);
    if (!sb?.length || !sa.length) continue;
    let best = null;
    for (const pa of sa)
      for (const pb of sb) {
        const gap = Math.abs(dayNumber(pa.date) - dayNumber(pb.date));
        if (gap <= windowDays && (!best || gap < best.gap))
          best = { gap, x: pa.value, y: pb.value };
      }
    if (best) {
      ids.push(sid);
      xs.push(best.x);
      ys.push(best.y);
      gaps.push(best.gap);
    }
  }
  return { ids, xs, ys, gaps };
}

/** Holm step-down adjusted p-values (family-wise error). Returns adjusted values in the input order. */
export function holm(ps) {
  const m = ps.length;
  const order = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]);
  const out = new Array(m);
  let run = 0;
  order.forEach(([p, i], j) => {
    run = Math.max(run, Math.min(1, (m - j) * p));
    out[i] = run;
  });
  return out;
}
/** Benjamini-Hochberg adjusted p-values (false discovery rate). Returns adjusted values in the input order. */
export function benjaminiHochberg(ps) {
  const m = ps.length;
  const order = ps.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]);
  const out = new Array(m);
  let run = 1;
  order.forEach(([p, i], j) => {
    run = Math.min(run, Math.min(1, (p * m) / (m - j)));
    out[i] = run;
  });
  return out;
}

/**
 * Correlation of every pair of variables. Pairs from two different sources are the "cross-source" family: Holm and
 * Benjamini-Hochberg adjusted p-values are computed across that family only. `align` (days) switches to
 * nearest-in-time pairing for pairs where both variables carry dates.
 */
export function correlationMatrix(vars, { align = null } = {}) {
  const pairs = [];
  for (let i = 0; i < vars.length; i++)
    for (let j = i + 1; j < vars.length; j++) {
      const a = vars[i];
      const b = vars[j];
      const aligned = align && a.series.size && b.series.size;
      const p = aligned ? alignedPairs(a, b, align) : pairsFromValues(a, b);
      pairs.push({
        a: a.key,
        b: b.key,
        aLabel: fullLabel(a), bLabel: fullLabel(b),
        cross: a.sourceId !== b.sourceId,
        aligned: Boolean(aligned),
        ...corrFromPairs(p.xs, p.ys, { intervalX: isInterval(a), intervalY: isInterval(b) }),
      });
    }
  const family = pairs.filter((p) => p.cross && p.spearman);
  const ph = holm(family.map((p) => p.spearman.p));
  const pb = benjaminiHochberg(family.map((p) => p.spearman.p));
  family.forEach((p, i) => {
    p.spearman.pHolm = ph[i];
    p.spearman.pBH = pb[i];
  });
  return {
    vars: vars.map((v) => ({ key: v.key, label: fullLabel(v), sourceName: v.sourceName, kind: v.kind })),
    pairs,
    familySize: family.length,
    align,
  };
}
export const pairOf = (matrix, ka, kb) =>
  matrix.pairs.find((p) => (p.a === ka && p.b === kb) || (p.a === kb && p.b === ka));

/* ---------- concordance ---------- */

/**
 * Students whose standing (percentile among the students who have both) differs by `gap` points or more.
 * The percentile is within this group of students, so it says "high or low compared with these students".
 */
export function concordance(a, b, { gap = 40 } = {}) {
  const { ids, xs, ys } = pairsFromValues(a, b);
  if (ids.length < MIN_N)
    return { n: ids.length, flagged: [], reason: `Only ${ids.length} students have both.` };
  const pct = (arr) => ranks(arr).map((r) => (100 * (r - 0.5)) / arr.length);
  const pa = pct(xs);
  const pb = pct(ys);
  const flagged = ids
    .map((sid, i) => ({ sid, pa: pa[i], pb: pb[i], diff: pa[i] - pb[i], a: xs[i], b: ys[i] }))
    .filter((r) => Math.abs(r.diff) >= gap)
    .sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff))
    .map((r) => ({ ...r, direction: r.diff > 0 ? "a-higher" : "b-higher" }));
  return { n: ids.length, gap, flagged, agreeShare: 1 - flagged.length / ids.length };
}

/* ---------- coverage ---------- */

/** Students x sources. A cell counts how many of the source's score columns have a value for the student. */
export function coverage({ roster, vars, sources }) {
  const groups = [
    { id: ACCESS_SOURCE_ID, name: "WIDA ACCESS" },
    ...sources.map((s) => ({ id: s.id, name: s.name })),
  ].filter((g) => g.id !== ACCESS_SOURCE_ID || vars.some((v) => v.sourceId === ACCESS_SOURCE_ID));
  const base = (g) => vars.filter((v) => v.sourceId === g.id && !v.derived);
  const rows = roster.map((st) => ({
    id: st.id,
    name: st.name,
    section: st.section,
    cells: groups.map((g) => ({
      source: g.id,
      present: base(g).filter((v) => v.values.has(st.id)).length,
      possible: base(g).length,
    })),
  }));
  const bySource = groups.map((g, i) => {
    const have = rows.filter((r) => r.cells[i].present > 0).length;
    return {
      id: g.id,
      name: g.name,
      students: have,
      share: roster.length ? have / roster.length : null,
    };
  });
  const inAll = rows.filter((r) => r.cells.every((c) => c.present > 0)).length;
  return {
    groups,
    rows,
    bySource,
    inAll,
    inAllShare: roster.length ? inAll / roster.length : null,
    total: roster.length,
  };
}

/* ---------- merged table and export ---------- */

/** One row per roster student, one column per variable (change variables included). Blank means no value, never zero. */
export function mergedTable(roster, vars) {
  const cols = vars.map((v) => ({ key: v.key, header: fullLabel(v) }));
  return {
    headers: ["Student", "Group", ...cols.map((c) => c.header)],
    rows: roster.map((st) => [
      st.name,
      st.section || "",
      ...vars.map((v) => (v.values.has(st.id) ? Number(v.values.get(st.id).toFixed(4)) : "")),
    ]),
  };
}
const csvCell = (v) => {
  let t = typeof v === "number" ? String(v) : String(v ?? "");
  if (typeof v !== "number" && /^[=+\-@\t\r]/.test(t)) t = `'${t}`; // spreadsheet formula guard for text cells
  return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
export const toCsv = ({ headers, rows }) =>
  [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");

/* ---------- plain-language findings ---------- */

const f2 = (x) => (x >= 0 ? "" : "−") + Math.abs(x).toFixed(2);
/** Sentences for the strongest cross-source pairs. Always carries n, the interval, and an adjusted-p statement. */
export const adjusted = (s, adjust = "holm") => (adjust === "bh" ? s.pBH : adjust === "none" ? s.p : s.pHolm);
export function findings(matrix, { max = 6, minAbs = 0.3, adjust = "holm" } = {}) {
  const cross = matrix.pairs
    .filter((p) => p.cross && p.spearman)
    .sort((x, y) => Math.abs(y.spearman.r) - Math.abs(x.spearman.r));
  const out = [];
  for (const p of cross) {
    if (Math.abs(p.spearman.r) < minAbs) continue;
    const s = p.spearman;
    const dir = s.r > 0 ? "tend to go up together" : "tend to move in opposite directions";
    const pa = adjusted(s, adjust);
    const held = pa != null && pa < 0.05;
    out.push({
      a: p.a,
      b: p.b,
      small: p.small,
      held,
      text: `${p.aLabel} and ${p.bLabel} ${dir} (Spearman rank correlation ${f2(s.r)}, ${strongestWord(s.r)}; 95% interval ${f2(s.lo)} to ${f2(s.hi)}; ${p.n} students). ${adjust === "none" ? (held ? "Unadjusted, this is below p = 0.05, but many comparisons were made, so expect some false alarms." : "Even unadjusted, this is not clearly different from zero.") : held ? "This stays distinguishable from zero after adjusting for the number of comparisons." : "After adjusting for the number of comparisons this is not clearly different from zero."}${p.small ? ` Only ${p.n} students: treat it as a hint, not a pattern.` : ""}`,
    });
    if (out.length >= max) break;
  }
  return out;
}
