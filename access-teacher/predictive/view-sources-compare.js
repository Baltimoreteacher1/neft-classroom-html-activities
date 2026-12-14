// Data sources, "Compare sources": per-source descriptive stats, a harmonized chart (percentile or z-score, inline
// SVG), a correlation heatmap that is also a readable table, plain-language findings, where two sources disagree,
// and the merged student x source table as CSV. Cross-source results are exploratory and say so. Levels are ordinal:
// they appear only in rank-based results. Missing values stay missing.
import { h, s, table } from "./dom.js";
import {
  adjusted,
  concordance,
  correlationMatrix,
  describeVar,
  findings,
  fullLabel,
  harmonize,
  isInterval,
  mergedTable,
  toCsv,
} from "./ms-analysis.js";

const cmp = {
  method: "percentile",
  picked: null,
  student: "",
  adjust: "holm",
  align: false,
  days: 45,
  a: "",
  b: "",
  gap: 40,
};
const KIND_WORD = { scale: "score", percent: "percent", ordinal: "level (rank only)" };
const f2 = (x) => (x == null ? "—" : `${x < 0 ? "−" : ""}${Math.abs(x).toFixed(2)}`);
const f1 = (x) => (x == null ? "—" : x.toFixed(1));
const p3 = (p) => (p == null ? "—" : p < 0.001 ? "< 0.001" : p.toFixed(3));
const ord = (n) => {
  const r = Math.round(n);
  const t = r % 100;
  return `${r}${t >= 11 && t <= 13 ? "th" : ["th", "st", "nd", "rd"][r % 10] || "th"}`;
};
const NAVY = "#17324D";
const TEAL = "#1FA6A2";
const AMBER = "#F2C15B";

function pickedVars(ctx) {
  const keys = new Set(ctx.vars.map((v) => v.key));
  if (!cmp.picked) cmp.picked = new Set(ctx.vars.filter((v) => !v.derived).map((v) => v.key));
  cmp.picked = new Set([...cmp.picked].filter((k) => keys.has(k)));
  return ctx.vars.filter((v) => cmp.picked.has(v.key));
}

function chooser(ws, ctx) {
  return h(
    "fieldset",
    { class: "ms-choose" },
    h("legend", {}, "Scores to include"),
    ctx.vars.map((v, i) => {
      const id = `msPick${i}`;
      const box = h("input", {
        type: "checkbox",
        id,
        checked: cmp.picked.has(v.key),
        on: {
          change: (e) => (
            e.target.checked ? cmp.picked.add(v.key) : cmp.picked.delete(v.key),
            ws.rerender(),
            setTimeout(() => document.getElementById(id)?.focus(), 0)
          ),
        },
      });
      return h(
        "label",
        { class: "ms-check", for: id },
        box,
        h(
          "span",
          {},
          fullLabel(v),
          h("small", { class: "ms-sub" }, ` ${KIND_WORD[v.kind]}, ${v.values.size} students`),
        ),
      );
    }),
    h(
      "p",
      { class: "pi-note" },
      "Change columns hold last minus first for sources with dates. Levels are ordered, not equal steps, so they only appear in rank-based results.",
    ),
  );
}

/* ---------- descriptive stats ---------- */

function describeTable(ctx, vars) {
  const total = ctx.roster.length;
  const rows = vars.map((v) => {
    const d = describeVar(v);
    const ordinal = v.kind === "ordinal";
    return [
      fullLabel(v),
      KIND_WORD[v.kind],
      `${d.n} of ${total}`,
      ordinal ? "—" : f1(d.mean),
      f1(d.median),
      ordinal ? "—" : f1(d.sd),
      d.n ? `${f1(d.min)} to ${f1(d.max)}` : "—",
      d.small
        ? "Fewer than 10 students: describe, do not generalize."
        : d.ceilingShare > 0.25
          ? "Many at the top of the scale."
          : "",
    ];
  });
  return table(
    "Each score on its own, for the students who have it",
    ["Score", "Kind", "Students", "Mean", "Median", "SD", "Range", "Note"],
    rows,
    { className: "pi-table ms-desc" },
  );
}

/* ---------- harmonized chart ---------- */

const W = 600;
const PAD = 16;
function strip(v, ctx, method, who) {
  const lo = method === "z" ? -3 : 0;
  const hi = method === "z" ? 3 : 100;
  const x = (val) => PAD + ((Math.max(lo, Math.min(hi, val)) - lo) / (hi - lo)) * (W - 2 * PAD);
  const ticks = method === "z" ? [-3, -2, -1, 0, 1, 2, 3] : [0, 25, 50, 75, 100];
  const vals = [...v.harmonized.entries()].sort((a, b) => a[1] - b[1]);
  const sorted = vals.map((e) => e[1]);
  const med =
    sorted.length % 2
      ? sorted[(sorted.length - 1) / 2]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const mine = who ? v.harmonized.get(who) : undefined;
  const nm = who ? ctx.roster.find((r) => r.id === who)?.name : "";
  const dots = vals.map(([id, val], i) =>
    s("circle", {
      cx: x(val).toFixed(1),
      cy: 24 + ((i % 3) - 1) * 6,
      r: 4.5,
      fill: TEAL,
      "fill-opacity": 0.75,
      stroke: NAVY,
      "stroke-width": 1,
    }),
  );
  const label = `${fullLabel(v)}: ${vals.length} students, median ${method === "z" ? f2(med) : ord(med)}${mine != null ? `; ${nm} ${method === "z" ? f2(mine) : ord(mine)}` : ""}`;
  return h(
    "div",
    { class: "ms-strip" },
    h(
      "p",
      { class: "ms-strip-label" },
      fullLabel(v),
      h("small", { class: "ms-sub" }, ` ${vals.length} students`),
    ),
    s(
      "svg",
      {
        viewBox: `0 0 ${W} 52`,
        role: "img",
        "aria-label": label,
        class: "ms-strip-svg",
        focusable: "false",
      },
      s("line", { x1: PAD, x2: W - PAD, y1: 24, y2: 24, stroke: "#9aa7b4", "stroke-width": 1 }),
      ticks.map((t) => [
        s("line", { x1: x(t), x2: x(t), y1: 40, y2: 45, stroke: NAVY, "stroke-width": 1 }),
        s(
          "text",
          { x: x(t), y: 51, "text-anchor": "middle", "font-size": 10, fill: NAVY },
          String(t),
        ),
      ]),
      dots,
      s("line", { x1: x(med), x2: x(med), y1: 8, y2: 40, stroke: NAVY, "stroke-width": 2.5 }),
      mine != null
        ? s("path", {
            d: `M${x(mine)} 10 l8 9 l-8 9 l-8 -9 z`,
            fill: AMBER,
            stroke: NAVY,
            "stroke-width": 1.5,
          })
        : null,
    ),
  );
}
function chartSection(ws, ctx, vars) {
  const hz = harmonize(vars, cmp.method);
  const who = ctx.roster.some((r) => r.id === cmp.student) ? cmp.student : "";
  const method = cmp.method;
  const cell = (v, id) =>
    v.harmonized.has(id)
      ? method === "z"
        ? f2(v.harmonized.get(id))
        : String(Math.round(v.harmonized.get(id)))
      : "—";
  return h(
    "section",
    { class: "pi-card", "aria-labelledby": "msChartH" },
    h("h3", { id: "msChartH" }, "Different scales on one chart"),
    h(
      "p",
      {},
      "Each line is one score. Each dot is a student, placed by where they stand among the students who have that score, so a 100 to 300 scale and a 0 to 100 percent can be read together.",
    ),
    h(
      "div",
      { class: "ms-controls" },
      h(
        "div",
        { class: "ms-field" },
        h("label", { for: "msMethod" }, "Place students by"),
        h(
          "select",
          {
            id: "msMethod",
            on: {
              change: (e) => (
                (cmp.method = e.target.value),
                ws.rerender(),
                setTimeout(() => document.getElementById("msMethod")?.focus(), 0)
              ),
            },
          },
          h(
            "option",
            { value: "percentile", selected: method === "percentile" },
            "Percentile among these students (0 to 100)",
          ),
          h(
            "option",
            { value: "z", selected: method === "z" },
            "Z-score (standard deviations from the mean)",
          ),
        ),
      ),
      h(
        "div",
        { class: "ms-field" },
        h("label", { for: "msWho" }, "Highlight one student"),
        h(
          "select",
          {
            id: "msWho",
            on: {
              change: (e) => (
                (cmp.student = e.target.value),
                ws.rerender(),
                setTimeout(() => document.getElementById("msWho")?.focus(), 0)
              ),
            },
          },
          h("option", { value: "" }, "No one"),
          ctx.roster.map((r) => h("option", { value: r.id, selected: r.id === who }, r.name)),
        ),
      ),
    ),
    h(
      "p",
      { class: "ms-legend" },
      h("span", { class: "ms-key-dot", "aria-hidden": "true" }),
      " one student   ",
      h("span", { class: "ms-key-bar", "aria-hidden": "true" }),
      " median   ",
      h("span", { class: "ms-key-diamond", "aria-hidden": "true" }),
      " highlighted student",
    ),
    hz.used.length
      ? hz.used.map((v) => strip(v, ctx, method, who))
      : h(
          "p",
          { class: "pi-note", role: "status" },
          "Nothing to chart: each score needs at least 3 students with some spread.",
        ),
    hz.skipped.length
      ? h(
          "ul",
          { class: "ms-warn" },
          hz.skipped.map((k) => h("li", {}, `${k.label}: ${k.reason}`)),
        )
      : null,
    method === "percentile"
      ? h(
          "p",
          { class: "pi-note" },
          "A percentile here means rank among these students only. It is not a national norm.",
        )
      : null,
    hz.used.length
      ? h(
          "details",
          { class: "pi-more" },
          h("summary", {}, "Show the chart as a table"),
          table(
            `Each student's ${method === "z" ? "z-score" : "percentile"} for every score`,
            ["Student", ...hz.used.map(fullLabel)],
            ctx.roster.map((r) => [r.name, ...hz.used.map((v) => cell(v, r.id))]),
            { className: "pi-table ms-harm" },
          ),
        )
      : null,
  );
}

/* ---------- correlation heatmap, pairs and findings ---------- */

const bucket = (r) =>
  Math.abs(r) < 0.2 ? 0 : Math.abs(r) < 0.4 ? 1 : Math.abs(r) < 0.6 ? 2 : Math.abs(r) < 0.8 ? 3 : 4;
function heatmap(matrix, vars) {
  const find = (a, b) =>
    matrix.pairs.find((p) => (p.a === a.key && p.b === b.key) || (p.a === b.key && p.b === a.key));
  const head = h(
    "tr",
    {},
    h("td", {}),
    vars.map((v, i) => h("th", { scope: "col", title: fullLabel(v) }, String(i + 1))),
  );
  const body = vars.map((a, i) =>
    h(
      "tr",
      {},
      h("th", { scope: "row" }, `${i + 1}. ${fullLabel(a)}`),
      vars.map((b) => {
        if (a === b) return h("td", { class: "ms-h-self" }, "—");
        const p = find(a, b);
        if (!p?.spearman)
          return h(
            "td",
            { class: "ms-h-na", title: p?.reason || "" },
            "n/a",
            h("small", {}, ` n ${p?.n ?? 0}`),
          );
        const r = p.spearman.r;
        return h(
          "td",
          {
            class: `ms-h ${r >= 0 ? "ms-pos" : "ms-neg"} ms-h${bucket(r)}${p.cross ? "" : " is-within"}`,
            title: `${fullLabel(a)} with ${fullLabel(b)}: Spearman ${f2(r)}, ${p.n} students${p.small ? ", small group" : ""}${p.cross ? "" : ", same source"}`,
          },
          h("strong", {}, `${r >= 0 ? "+" : "−"}${Math.abs(r).toFixed(2)}`),
          h("small", {}, ` n ${p.n}${p.small ? " small" : ""}`),
        );
      }),
    ),
  );
  return h(
    "div",
    {
      class: "pi-table-wrap",
      role: "region",
      "aria-label": "Correlation table: Spearman rank correlation for every pair of scores",
      tabindex: "0",
    },
    h(
      "table",
      { class: "pi-table ms-heat" },
      h(
        "caption",
        {},
        "Spearman rank correlation for every pair of scores. Number first, then how many students had both.",
      ),
      h("thead", {}, head),
      h("tbody", {}, body),
    ),
  );
}
function pairsTable(matrix) {
  const rows = matrix.pairs
    .filter((p) => p.cross && p.spearman)
    .sort((x, y) => Math.abs(y.spearman.r) - Math.abs(x.spearman.r))
    .slice(0, 20)
    .map((p) => {
      const sp = p.spearman;
      return [
        `${p.aLabel} with ${p.bLabel}${p.aligned ? " (matched by date)" : ""}`,
        String(p.n),
        `${f2(sp.r)} (${sp.word})`,
        `${f2(sp.lo)} to ${f2(sp.hi)}`,
        p.pearson
          ? `${f2(p.pearson.r)} (${f2(p.pearson.lo)} to ${f2(p.pearson.hi)})`
          : "Not used: a level is not an equal-step score.",
        p3(sp.p),
        cmp.adjust === "none" ? "Not adjusted" : p3(adjusted(sp, cmp.adjust)),
        p.small ? "Small group: a hint only." : "",
      ];
    });
  return rows.length
    ? table(
        "Comparisons between different sources, strongest first (up to 20)",
        [
          "Pair",
          "Students",
          "Spearman rho",
          "95% interval",
          "Pearson r (scores and percents only)",
          "p, unadjusted",
          `p, ${cmp.adjust === "bh" ? "Benjamini-Hochberg" : cmp.adjust === "holm" ? "Holm" : "adjusted"}`,
          "Caution",
        ],
        rows,
        { className: "pi-table ms-pairs" },
      )
    : null;
}
function relateSection(ws, ctx, vars) {
  const dated = vars.filter((v) => v.series.size >= 4);
  const matrix = correlationMatrix(vars, {
    align: cmp.align && dated.length >= 2 ? cmp.days : null,
  });
  const notes = findings(matrix, { adjust: cmp.adjust });
  const re = () => (ws.rerender(), void 0);
  const keep = (id) => setTimeout(() => document.getElementById(id)?.focus(), 0);
  return h(
    "section",
    { class: "pi-card", "aria-labelledby": "msRelH" },
    h("h3", { id: "msRelH" }, "How the sources relate"),
    h(
      "p",
      { class: "ms-caution", role: "note" },
      h("strong", {}, "Exploratory. "),
      "Each result uses only the students who have both scores, so n differs by pair. A correlation shows that two scores move together in this group. It does not show that one causes the other, and a small group can show a pattern by chance.",
    ),
    h(
      "div",
      { class: "ms-controls" },
      h(
        "div",
        { class: "ms-field" },
        h("label", { for: "msAdj" }, "Adjust for many comparisons"),
        h(
          "select",
          {
            id: "msAdj",
            on: { change: (e) => ((cmp.adjust = e.target.value), re(), keep("msAdj")) },
          },
          h("option", { value: "holm", selected: cmp.adjust === "holm" }, "Holm (strict)"),
          h(
            "option",
            { value: "bh", selected: cmp.adjust === "bh" },
            "Benjamini-Hochberg (false discovery rate)",
          ),
          h("option", { value: "none", selected: cmp.adjust === "none" }, "None (show raw p only)"),
        ),
      ),
      dated.length >= 2
        ? h(
            "div",
            { class: "ms-field" },
            h(
              "label",
              { class: "ms-check", for: "msAlign" },
              h("input", {
                id: "msAlign",
                type: "checkbox",
                checked: cmp.align,
                on: { change: (e) => ((cmp.align = e.target.checked), re(), keep("msAlign")) },
              }),
              h("span", {}, "Pair scores that were taken close in time"),
            ),
            h("label", { for: "msDays" }, "Within this many days"),
            h("input", {
              id: "msDays",
              type: "number",
              min: "1",
              max: "365",
              value: String(cmp.days),
              on: {
                change: (e) => (
                  (cmp.days = Math.max(1, Math.min(365, Number(e.target.value) || 45))),
                  re(),
                  keep("msDays")
                ),
              },
            }),
          )
        : null,
    ),
    h(
      "p",
      { class: "ms-legend" },
      "Teal cells: the two scores rise together. Amber cells: one rises as the other falls. Darker means stronger. The number and its sign are always printed. Italic cells compare two columns from the same file.",
    ),
    heatmap(matrix, vars),
    h("h4", {}, "What this says in plain words"),
    notes.length
      ? h(
          "ul",
          { class: "ms-findings" },
          notes.map((n) => h("li", {}, n.text)),
        )
      : h(
          "p",
          { class: "pi-note", role: "status" },
          "No pair of scores from different sources has a moderate or stronger rank correlation among the students who have both.",
        ),
    pairsTable(matrix),
    h(
      "details",
      { class: "pi-more" },
      h("summary", {}, "How these numbers are made"),
      h(
        "p",
        {},
        `Spearman rank correlation is the main method because it works for levels and for scores. It uses ranks, so it does not assume equal steps. Pearson r is shown only when both scores are points or percents. Intervals use the Fisher z transform (Spearman: standard error sqrt(1.06 / (n - 3))). The p-value uses a t approximation with n - 2 degrees of freedom, which is rough for small groups. Adjusted p-values count only the ${matrix.familySize} comparisons between different sources. A pair needs at least 4 students; under 10 is marked small.`,
      ),
    ),
  );
}

/* ---------- disagreement ---------- */

function disagreeSection(ws, ctx, vars) {
  if (vars.length < 2) return null;
  const keyOk = (k) => vars.some((v) => v.key === k);
  if (!keyOk(cmp.a)) cmp.a = vars[0].key;
  if (!keyOk(cmp.b) || cmp.b === cmp.a)
    cmp.b = (
      vars.find((v) => v.sourceId !== vars.find((x) => x.key === cmp.a).sourceId) ||
      vars.find((v) => v.key !== cmp.a)
    ).key;
  const A = vars.find((v) => v.key === cmp.a);
  const B = vars.find((v) => v.key === cmp.b);
  const res = concordance(A, B, { gap: cmp.gap });
  const pick = (id, key, label) =>
    h(
      "div",
      { class: "ms-field" },
      h("label", { for: id }, label),
      h(
        "select",
        {
          id,
          on: {
            change: (e) => (
              (cmp[key] = e.target.value),
              ws.rerender(),
              setTimeout(() => document.getElementById(id)?.focus(), 0)
            ),
          },
        },
        vars.map((v) => h("option", { value: v.key, selected: v.key === cmp[key] }, fullLabel(v))),
      ),
    );
  const name = (id) => ctx.roster.find((r) => r.id === id)?.name || id;
  return h(
    "section",
    { class: "pi-card", "aria-labelledby": "msDisH" },
    h("h3", { id: "msDisH" }, "Where two sources disagree"),
    h(
      "p",
      {},
      "Pick two scores. Students whose standing differs by the gap or more are listed. Use change columns to ask, for example, whether ACCESS growth and growth on a unit test went the same way.",
    ),
    h(
      "div",
      { class: "ms-controls" },
      pick("msDa", "a", "First score"),
      pick("msDb", "b", "Second score"),
      h(
        "div",
        { class: "ms-field" },
        h("label", { for: "msGap" }, "Gap in percentile points"),
        h("input", {
          id: "msGap",
          type: "number",
          min: "20",
          max: "80",
          step: "5",
          value: String(cmp.gap),
          on: {
            change: (e) => (
              (cmp.gap = Math.max(20, Math.min(80, Number(e.target.value) || 40))),
              ws.rerender(),
              setTimeout(() => document.getElementById("msGap")?.focus(), 0)
            ),
          },
        }),
      ),
    ),
    res.reason
      ? h("p", { class: "pi-note", role: "status" }, res.reason)
      : [
          h(
            "p",
            { role: "status" },
            `${res.flagged.length} of ${res.n} students stand ${cmp.gap} or more percentile points apart on these two scores. Percentiles are among the ${res.n} students who have both.`,
          ),
          res.flagged.length
            ? h(
                "ul",
                { class: "ms-findings" },
                res.flagged.map((f) =>
                  h(
                    "li",
                    {},
                    `${name(f.sid)}: ${ord(f.pa)} percentile on ${fullLabel(A)}, ${ord(f.pb)} on ${fullLabel(B)}. Higher on ${f.direction === "a-higher" ? "the first" : "the second"}.`,
                  ),
                ),
              )
            : null,
          h(
            "p",
            { class: "pi-note" },
            "A gap is a reason to look at the student's work and context. Tests differ in content, language demand, timing and scale, so a gap is not a verdict. With few students, one score can move a percentile a lot.",
          ),
        ],
  );
}

function exportSection(ctx) {
  const go = () => {
    const blob = new Blob([`﻿${toCsv(mergedTable(ctx.roster, ctx.vars))}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = h("a", { href: url, download: "data-sources-merged.csv" });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return h(
    "section",
    { class: "pi-card", "aria-labelledby": "msExpH" },
    h("h3", { id: "msExpH" }, "Export the merged table"),
    h(
      "p",
      {},
      "One row per student, one column per score, blank where a student has no value. This file contains student names: store and share it like any student record.",
    ),
    h(
      "button",
      { type: "button", class: "btn", "data-ms-export": "", on: { click: go } },
      "Download merged table (CSV)",
    ),
  );
}

export function renderCompare(ws, ctx) {
  const nSources = new Set(ctx.vars.map((v) => v.sourceId)).size;
  if (ctx.vars.length < 2 || nSources < 2)
    return h(
      "p",
      { class: "pi-empty", role: "status" },
      "Comparing needs scores from at least two sources, counting WIDA ACCESS. Add a source on the Sources tab" +
        (ws.mode === "demo" ? " or restore the sample sources." : "."),
    );
  const vars = pickedVars(ctx);
  return h(
    "div",
    { class: "pi-stack" },
    h("section", { class: "pi-card" }, h("h3", {}, "What to compare"), chooser(ws, ctx)),
    vars.length
      ? [
          h(
            "section",
            { class: "pi-card" },
            h("h3", {}, "Each source on its own"),
            describeTable(ctx, vars),
          ),
          chartSection(ws, ctx, vars),
          vars.length >= 2 ? relateSection(ws, ctx, vars) : null,
          disagreeSection(ws, ctx, vars),
        ]
      : h("p", { class: "pi-note", role: "status" }, "Choose at least one score above."),
    exportSection(ctx),
  );
}
