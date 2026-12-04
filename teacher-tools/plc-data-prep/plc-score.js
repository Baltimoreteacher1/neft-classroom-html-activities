// PLC Data Prep: score bands, distribution, item and skill analysis, language-level breakdown, comparison over time.
// Pure functions over a saved assessment (shape in plc-store.js). No DOM, no storage.
import { nameKey, toNum } from "./plc-parse.js";

export const BANDS = [
  { key: "ex", label: "Exceeds", tag: "Extension" },
  { key: "pr", label: "Proficient", tag: "On track" },
  { key: "ap", label: "Approaching", tag: "Re-teach" },
  { key: "be", label: "Below", tag: "Re-teach" },
];
export const BAND_LABEL = Object.fromEntries(BANDS.map((b) => [b.key, b.label]));
export const DEFAULT_CUTS = { ex: 90, pr: 70, ap: 55 };
export const CUT_PRESETS = [
  { label: "90 / 70 / 55", cuts: { ex: 90, pr: 70, ap: 55 } },
  { label: "90 / 80 / 65", cuts: { ex: 90, pr: 80, ap: 65 } },
  { label: "85 / 70 / 60", cuts: { ex: 85, pr: 70, ap: 60 } },
];

export const r0 = (n) => Math.round(n);
export const r1 = (n) => Math.round(n * 10) / 10;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => (xs.length ? sum(xs) / xs.length : 0);

/** Cut scores in percent. Older saved assessments only have `threshold`, so Approaching sits 15 points under it. */
export function cutsOf(a) {
  const c = a?.cuts;
  if (c && [c.ex, c.pr, c.ap].every((v) => Number.isFinite(Number(v)))) {
    return { ex: Number(c.ex), pr: Number(c.pr), ap: Number(c.ap) };
  }
  const thr = toNum(a?.threshold);
  const pr = thr === null ? DEFAULT_CUTS.pr : thr;
  return { ex: Math.max(90, pr + 1), pr, ap: Math.max(1, pr - 15) };
}

/** Empty string when the cuts are usable, otherwise a plain sentence for the teacher. */
export function checkCuts(c) {
  if (![c.ex, c.pr, c.ap].every((v) => Number.isFinite(v)))
    return "Enter a number for each cut score.";
  if (c.ap < 1 || c.ex > 100) return "Cut scores must be between 1 and 100.";
  if (!(c.ex > c.pr && c.pr > c.ap))
    return "Cut scores go down the page: Exceeds is higher than Proficient, which is higher than Approaching.";
  return "";
}

export function bandOf(pct, cuts) {
  if (pct === null || pct === undefined) return null;
  if (pct >= cuts.ex) return "ex";
  if (pct >= cuts.pr) return "pr";
  if (pct >= cuts.ap) return "ap";
  return "be";
}

/** A student's total: the sum of their item scores when the assessment has items, otherwise the typed score. */
export function studentTotal(a, st) {
  if (a.items?.length && st.items) {
    const vals = a.items.map((it) => st.items[it.key]).filter((v) => Number.isFinite(v));
    if (vals.length) return sum(vals);
  }
  return toNum(st.score);
}

export function initials(name) {
  const parts = String(name ?? "").match(/[\p{L}\p{N}]+/gu) || [];
  return parts.length ? `${parts.map((p) => p[0].toUpperCase()).join("")}.` : "(unnamed)";
}
export const shown = (name, mode) => (mode === "initials" ? initials(name) : name || "(unnamed)");

const histogram = (pcts, cuts) =>
  Array.from({ length: 10 }, (_, i) => ({
    from: i * 10,
    to: i === 9 ? 100 : i * 10 + 9,
    count: pcts.filter((p) => Math.min(9, Math.max(0, Math.floor(p / 10))) === i).length,
    band: bandOf(i * 10 + 5, cuts),
  }));

function analyzeItems(a, scored, cuts) {
  const items = (a.items || []).map((it) => {
    const got = scored.filter((s) => Number.isFinite(s.st.items?.[it.key]));
    const earned = sum(got.map((s) => s.st.items[it.key]));
    const missed = got.filter((s) => s.st.items[it.key] / it.max < 0.5);
    return {
      ...it,
      n: got.length,
      pct: got.length ? (earned / (got.length * it.max)) * 100 : null,
      missedBy: missed.map((s) => s.st.name),
      missedLow: missed.filter((s) => s.band === "be" || s.band === "ap").length,
    };
  });
  const skillNames = [...new Set(items.map((i) => i.skill).filter(Boolean))];
  const skills = skillNames.map((skill) => {
    const mine = items.filter((i) => i.skill === skill);
    const perStudent = scored
      .map((s) => {
        const got = mine.filter((i) => Number.isFinite(s.st.items?.[i.key]));
        const max = sum(got.map((i) => i.max));
        return max
          ? { name: s.st.name, pct: (sum(got.map((i) => s.st.items[i.key])) / max) * 100 }
          : null;
      })
      .filter(Boolean);
    return {
      skill,
      items: mine.map((i) => i.label),
      n: perStudent.length,
      pct: mean(perStudent.map((p) => p.pct)),
      below: perStudent.filter((p) => p.pct < cuts.pr).map((p) => p.name),
    };
  });
  return { items, skills };
}

function groupBy(scored, keyOf, cuts) {
  const map = new Map();
  for (const s of scored) {
    const k = keyOf(s.st);
    if (k === "" || k === 0) continue;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(s);
  }
  return [...map].map(([key, list]) => ({
    key,
    n: list.length,
    avgPct: mean(list.map((s) => s.pct)),
    atProfPct: (list.filter((s) => s.pct >= cuts.pr).length / list.length) * 100,
  }));
}

export function analyze(a) {
  const max = toNum(a.max) || 0;
  const cuts = cutsOf(a);
  const scored = [];
  let unscored = 0;
  for (const st of a.students || []) {
    const score = studentTotal(a, st);
    if (score === null || max <= 0) {
      unscored++;
      continue;
    }
    const pct = (score / max) * 100;
    scored.push({ st, name: st.name, score, pct, band: bandOf(pct, cuts) });
  }
  const bands = { ex: [], pr: [], ap: [], be: [] };
  for (const s of scored) bands[s.band].push(s);
  const pcts = scored.map((s) => s.pct).sort((x, y) => x - y);
  const mid = Math.floor(pcts.length / 2);
  const median = !pcts.length ? 0 : pcts.length % 2 ? pcts[mid] : (pcts[mid - 1] + pcts[mid]) / 2;
  const atProf = bands.ex.length + bands.pr.length;
  const wida = groupBy(scored, (st) => st.wida, cuts).sort((x, y) => x.key - y.key);
  const unknownWida = scored.filter((s) => !s.st.wida);
  return {
    max,
    cuts,
    count: scored.length,
    unscored,
    avgPts: mean(scored.map((s) => s.score)),
    avgPct: mean(pcts),
    median,
    atProf,
    atProfPct: scored.length ? (atProf / scored.length) * 100 : 0,
    bands,
    scored,
    bins: histogram(pcts, cuts),
    wida,
    unknownWida: wida.length && unknownWida.length ? unknownWida.length : 0,
    langs: groupBy(scored, (st) => (st.lang || "").trim().toLowerCase(), cuts)
      .map((g) => ({
        ...g,
        label: scored.find((s) => (s.st.lang || "").trim().toLowerCase() === g.key).st.lang.trim(),
      }))
      .sort((x, y) => y.n - x.n),
    ...analyzeItems(a, scored, cuts),
  };
}

/** One row per assessment, oldest first (undated ones keep the order they were saved in). */
export function timeline(list) {
  return list
    .map((a, i) => ({ a, i }))
    .sort((x, y) => (x.a.date || "").localeCompare(y.a.date || "") || x.i - y.i)
    .map(({ a }) => {
      const an = analyze(a);
      return {
        id: a.id,
        name: a.name || "Untitled",
        date: a.date || "",
        n: an.count,
        avgPct: an.avgPct,
        atProfPct: an.atProfPct,
      };
    });
}

/** Students found in both assessments (matched by name), with the change in percent and band. */
export function movement(prev, cur) {
  const before = new Map(analyze(prev).scored.map((s) => [nameKey(s.name), s]));
  const order = ["be", "ap", "pr", "ex"];
  const pairs = [];
  for (const s of analyze(cur).scored) {
    const p = before.get(nameKey(s.name));
    if (!p) continue;
    pairs.push({
      name: s.name,
      from: p.pct,
      to: s.pct,
      delta: s.pct - p.pct,
      fromBand: p.band,
      toBand: s.band,
      step: order.indexOf(s.band) - order.indexOf(p.band),
    });
  }
  return {
    pairs,
    up: pairs.filter((p) => p.step > 0),
    down: pairs.filter((p) => p.step < 0),
    avgChange: mean(pairs.map((p) => p.delta)),
  };
}
