// Instructional evidence timeline for one student: an SVG of classroom evidence by date (colour AND shape per
// domain), cycle bands, and official assessment dates in their own strip. Official scores are never plotted on
// the evidence axis. Entries without a score sit in a "no score" strip (missing, not zero). A table repeats
// everything in the chart, and a plain-language reading is shown. No trend line is ever drawn.
import { h, s, table } from "./dom.js";
import { addDays, cyclesOf, DOMAINS, daysBetween, timeline, perCriterionSeries } from "./evidence.js";
import { rubricById } from "./evidence-rubrics.js";
import { analyzeChange, independentShare } from "./evidence-stats.js";
import { recordsOf } from "./records.js";
import { ASSESSMENTS } from "./rules.js";
import { COLORS, explain, studentPicker } from "./view-common.js";
import { fmtDate, select } from "./view-evidence-common.js";

const W = 760;
const L = 44;
const R = 16;
const PLOT_TOP = 56;
const PLOT_H = 190;
const NOSCORE_Y = 276;
const H = 330;
const SHAPES = { Listening: "circle", Speaking: "square", Reading: "triangle", Writing: "diamond" };
const RESULT_WORDS = {
  "too-few-observations": "Not enough observations to describe a trend",
  "no-clear-change": "No clear change",
  "likely-increase": "Likely increase",
  "likely-decrease": "Likely decrease",
};

/** One domain marker (shape + colour) centred at x,y. `hollow` marks an entry with no score. */
export function marker(domain, x, y, { hollow = false, size = 6, cls = "" } = {}) {
  const color = COLORS[domain];
  const attrs = { class: `ev-dot ev-dot-${domain}${hollow ? " ev-dot-noscore" : ""} ${cls}`.trim(), stroke: color, fill: hollow ? "var(--surface)" : color, "stroke-width": 2 };
  const shape = SHAPES[domain];
  if (shape === "circle") return s("circle", { ...attrs, cx: x, cy: y, r: size });
  if (shape === "square") return s("rect", { ...attrs, x: x - size, y: y - size, width: size * 2, height: size * 2 });
  const pts = shape === "triangle" ? [[x, y - size - 1], [x + size + 1, y + size], [x - size - 1, y + size]] : [[x, y - size - 2], [x + size + 2, y], [x, y + size + 2], [x - size - 2, y]];
  return s("polygon", { ...attrs, points: pts.map((p) => p.join(",")).join(" ") });
}

function officialDates(student) {
  return recordsOf(student)
    .filter((r) => r.administrationDate)
    .map((r) => ({ date: r.administrationDate, label: ASSESSMENTS[r.assessmentType]?.short || r.assessmentType }));
}

/** Trim a label to the width available (about 7px per bold character). */
const fit = (text, px) => {
  const max = Math.max(0, Math.floor(px / 7));
  return text.length <= max ? text : max < 2 ? "" : `${text.slice(0, max - 1)}…`;
};

function chart(rows, official, cycles) {
  const dates = rows.map((r) => r.date);
  const lo = dates.reduce((a, b) => (a < b ? a : b));
  const hi = dates.reduce((a, b) => (a > b ? a : b));
  const from = addDays(lo, -5);
  const to = addDays(hi, 5);
  const span = Math.max(1, daysBetween(from, to));
  const x = (d) => L + (daysBetween(from, d) / span) * (W - L - R);
  const y = (v) => PLOT_TOP + ((4 - v) / 3) * PLOT_H;
  const inView = official.filter((o) => o.date >= addDays(from, -60) && o.date <= addDays(to, 60));
  const clip = (d) => (d < from ? from : d > to ? to : d);
  const svg = s("svg", { class: "ev-chart", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": "ev-chart-t ev-chart-d" });
  svg.append(s("title", { id: "ev-chart-t" }, "Classroom evidence timeline"), s("desc", { id: "ev-chart-d" }, `${rows.length} classroom entries from ${fmtDate(lo)} to ${fmtDate(hi)}. Scores run from 1 to 4. A table below lists every entry.`));
  for (const c of cycles.filter((c) => c.reviewDate >= from && c.startDate <= to)) {
    const x1 = x(clip(c.startDate));
    const x2 = x(clip(c.reviewDate));
    svg.append(s("g", { class: "ev-cycle" }, s("rect", { x: x1, y: PLOT_TOP - 6, width: Math.max(2, x2 - x1), height: PLOT_H + 12 }), s("text", { x: x1 + 4, y: PLOT_TOP + 8 }, fit(c.label, x2 - x1 - 8)), s("title", {}, `${c.label}, ${fmtDate(c.startDate)} to ${fmtDate(c.reviewDate)}`)));
  }
  for (const v of [1, 2, 3, 4]) svg.append(s("line", { class: "ev-grid", x1: L, x2: W - R, y1: y(v), y2: y(v) }), s("text", { class: "ev-axis", x: L - 8, y: y(v) + 4, "text-anchor": "end" }, String(v)));
    svg.append(s("text", { class: "ev-axis", x: L - 8, y: NOSCORE_Y + 4, "text-anchor": "end" }, "none"));
  svg.append(s("line", { class: "ev-grid", x1: L, x2: W - R, y1: NOSCORE_Y - 14, y2: NOSCORE_Y - 14 }));
  const used = new Map();
  for (const r of rows) {
    const hollow = r.mean == null;
    const cy = hollow ? NOSCORE_Y : y(r.mean);
    const key = `${r.date}|${Math.round(cy)}`;
    const k = used.get(key) || 0;
    used.set(key, k + 1);
    const g = s("g", { "aria-hidden": "true" }, marker(r.domain, x(r.date) + k * 9, cy, { hollow }));
    g.append(s("title", {}, `${fmtDate(r.date)}, ${r.domain}${r.rubric ? `, ${rubricById(r.rubric.id)?.title}, average ${r.mean.toFixed(1)}` : ", note only, no score"}`));
    svg.append(g);
  }
  svg.append(s("text", { class: "ev-axis", x: L, y: 18 }, "Official assessment dates (own strip, official scores not plotted)"));
  for (const o of inView) {
    const ox = x(clip(o.date));
    svg.append(s("g", { class: "ev-access-mark" }, s("title", {}, `${o.label} administration, ${fmtDate(o.date)}. Official scores are not shown on this chart.`), s("path", { d: `M${ox - 6},24 L${ox + 6},24 L${ox},38 Z` }), s("text", { x: ox, y: 50, "text-anchor": "middle" }, o.label)));
  }
  for (let i = 0; i <= 4; i++) {
    const d = addDays(from, Math.round((span * i) / 4));
    svg.append(s("text", { class: "ev-axis", x: x(d), y: H - 10, "text-anchor": i === 0 ? "start" : i === 4 ? "end" : "middle" }, fmtDate(d, false)));
  }
  return svg;
}

function legend(rows) {
  return h(
    "ul",
    { class: "ev-legend", "aria-label": "Domains" },
    DOMAINS.map((d) => {
      const n = rows.filter((r) => r.domain === d).length;
      const icon = s("svg", { viewBox: "0 0 20 20", width: "18", height: "18", "aria-hidden": "true" }, marker(d, 10, 10, { size: 5 }));
      return h("li", { class: n ? "" : "is-missing" }, icon, n ? `${d}: ${n} ${n === 1 ? "entry" : "entries"}` : `${d}: no evidence recorded`);
    }),
    h("li", {}, s("svg", { viewBox: "0 0 20 20", width: "18", height: "18", "aria-hidden": "true" }, s("circle", { class: "ev-dot ev-dot-noscore", cx: 10, cy: 10, r: 5, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2 })), "Hollow: note with no score"),
    h("li", {}, s("svg", { viewBox: "0 0 20 20", width: "18", height: "18", "aria-hidden": "true" }, s("g", { class: "ev-access-mark" }, s("path", { d: "M3,4 L17,4 L10,17 Z" }))), "Official assessment date"),
  );
}

const typeWord = (t) => RESULT_WORDS[t] || t;

function interpretation(rows, byRubric, official, rubricFocus) {
  const first = rows[0].date;
  const last = rows.at(-1).date;
  const missing = DOMAINS.filter((d) => !rows.some((r) => r.domain === d));
  const share = independentShare(rows);
  const results = byRubric.map(([id, list]) => ({ id, list, result: analyzeChange(list, { rubricId: id }) }));
  return explain({
    summary: `${rows.length} classroom ${rows.length === 1 ? "entry" : "entries"} from ${fmtDate(first)} to ${fmtDate(last)}.${missing.length ? ` No evidence recorded yet in ${missing.join(", ")}; that is missing information, not a low result.` : ""} ${share.reason}`,
    uncertain: "Classroom scores come from different tasks and a single teacher's judgment. Different rubrics are never compared, and no trend is drawn from fewer than four scored dates spread over at least two weeks.",
    act: "Pick one rubric in the filter to see its criteria over time. Use gaps to decide what to collect next.",
    evidence: h(
      "ul",
      { class: "ev-results", "data-testid": "ev-change" },
      results
        .filter((r) => !rubricFocus || r.id === rubricFocus)
        .map((r) => h("li", {}, h("strong", {}, `${rubricById(r.id)?.title}: ${typeWord(r.result.type)}.`), " ", r.result.reason)),
    ),
    how: h("p", {}, `Change is estimated only within one rubric, from entries that scored every criterion. It uses the Theil-Sen slope (the median of slopes between all pairs of dates) with a seeded bootstrap 95% interval. Official assessment dates (${official.length ? "shown" : "none on file"}) are markers only and are never part of this calculation.`),
  });
}

function criterionTable(ws, sid, rubricId, filters) {
  const series = perCriterionSeries(ws.state, sid, rubricId, filters);
  if (!series.entries) return null;
  const dates = [...new Set(series.criteria.flatMap((c) => [...c.points.map((p) => p.date), ...c.missingDates]))].sort();
  return table(`${series.rubric.title}: each criterion by date`, ["Criterion", ...dates.map((d) => fmtDate(d))], series.criteria.map((c) => [c.label, ...dates.map((d) => c.points.find((p) => p.date === d)?.score ?? "Not seen")]));
}

export function renderTimeline(ws) {
  const st = ws.students.find((x) => x.id === ws.selected) || ws.students[0];
  const root = h("section", { "data-testid": "ev-section-timeline", "aria-label": "Timeline" }, studentPicker(ws));
  if (!st) return root;
  const all = timeline(ws.state, st.id);
  const domain = ws.sub.evDomain || "";
  const rubricId = all.some((e) => e.rubric?.id === ws.sub.evRubric) ? ws.sub.evRubric : "";
  const rows = timeline(ws.state, st.id, { domain: domain || undefined, rubricId: rubricId || undefined });
  const usedRubrics = [...new Set(all.filter((e) => e.rubric).map((e) => e.rubric.id))];
  const set = (k, v) => {
    ws.sub[k] = v;
    ws.rerender();
  };
  root.append(
    h(
      "div",
      { class: "ev-row" },
      h("div", { class: "pi-field ev-field" }, h("label", { for: "ev-f-domain" }, "Domain"), select("ev-f-domain", [["", "All domains"], ...DOMAINS.map((d) => [d, d])], domain, { "data-testid": "ev-filter-domain", on: { change: (e) => set("evDomain", e.target.value) } })),
      h("div", { class: "pi-field ev-field" }, h("label", { for: "ev-f-rubric" }, "Rubric"), select("ev-f-rubric", [["", "All rubrics"], ...usedRubrics.map((id) => [id, rubricById(id)?.title || id])], rubricId, { "data-testid": "ev-filter-rubric", on: { change: (e) => set("evRubric", e.target.value) } })),
    ),
  );
  const official = officialDates(st);
  if (!rows.length) {
    root.append(h("div", { class: "pi-empty" }, h("h3", {}, `No classroom evidence for ${st.name} yet`), h("p", {}, all.length ? "Nothing matches these filters." : "Use Quick add to record the first entry. Missing evidence is shown as missing, never as a zero.")));
    return root;
  }
  const cycles = cyclesOf(ws.state).filter((c) => c.studentIds.includes(st.id));
  const byRubric = usedRubrics.map((id) => [id, all.filter((e) => e.rubric?.id === id)]);
  root.append(
    h("p", { class: "fine" }, "Classroom evidence only. The vertical axis is the classroom rubric score from 1 to 4. It is not an ACCESS score, and official assessment dates sit in their own strip. Dates far from this window are listed in the second table."),
    chart(rows, official, cycles),
    legend(rows),
    interpretation(rows, byRubric, official, rubricId),
    rubricId ? criterionTable(ws, st.id, rubricId, { domain: domain || undefined }) : null,
    h("h3", { class: "ev-sub" }, "Table of these entries"),
    table(
      `Classroom evidence for ${st.name}`,
      ["Date", "Domain", "Kind", "Rubric", "Average", "Attempt", "Support", "Cycle", "Note"],
      rows.map((r) => [fmtDate(r.date), r.domain, r.kind, r.rubric ? rubricById(r.rubric.id)?.title : "No rubric", r.mean == null ? "Not scored" : `${r.mean.toFixed(1)} (${r.scoredCount} scored)`, r.attempt || "", r.supportLevel || "", cycles.find((c) => c.id === r.cycleId)?.label || "", r.note]),
    ),
    official.length
      ? table("Official assessment dates (dates only; scores are on the Students page)", ["Date", "Assessment"], official.map((o) => [fmtDate(o.date), o.label]))
      : h("p", { class: "fine" }, "No official assessment dates on file for this student."),
  );
  return root;
}
