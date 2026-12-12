// Publisher-grade visual components & executive summary generators for WIDA Data Studio Reports.
// All DOM/SVG built via dom.js (zero innerHTML). Every SVG carries role="img", aria-label, <title> and <desc>.
// Strictly adheres to EduWonderLab Atlas palette (navy, teal, maritime blue, coral, warm ochre — zero purple).
import { fmt1, h, pct, s } from "./dom.js";
import { DOMAIN_FILL } from "./domain-style.js";
import { levelName, quartiles } from "./interpret.js";
import { DOMAINS } from "./rules.js";

const BAND_COLORS = ["#d6ecea", "#9ed7d2", "#5ebdb6", "#2b8e89", "#185d63", "#103549"];
const BAND_LABELS = ["1 Entering", "2 Emerging", "3 Developing", "4 Expanding", "5 Bridging", "6 Reaching"];

/**
 * Publisher-grade report masthead with optional locally stored school/teacher/term header fields,
 * provenance line, and confidentiality banner.
 */
export function reportMasthead({ ws, badge, title, dates, sources }) {
  const brand = ws.state?.reportBrand || {};
  const metaBits = [
    brand.school?.trim(),
    brand.term?.trim(),
    brand.teacher?.trim() ? `Prepared by ${brand.teacher.trim()}` : "",
  ].filter(Boolean);

  return h(
    "header",
    { class: "pi-pub-masthead" },
    h(
      "div",
      { class: "pi-pub-bar", "aria-hidden": "true" },
      h("span", { style: `background:${DOMAIN_FILL.Listening}` }),
      h("span", { style: `background:${DOMAIN_FILL.Reading}` }),
      h("span", { style: `background:${DOMAIN_FILL.Speaking}` }),
      h("span", { style: `background:${DOMAIN_FILL.Writing}` }),
    ),
    h(
      "div",
      { class: "pi-pub-top" },
      h("span", { class: "pi-pub-badge" }, badge || "WIDA Data Studio Report"),
      h(
        "p",
        { class: "pi-report-conf" },
        ws.mode === "demo"
          ? "SAMPLE CLASS: fictional students and results for practice."
          : "Confidential student record. Share only with authorized staff or families.",
      ),
    ),
    h("h2", { class: "pi-pub-title" }, title),
    metaBits.length ? h("p", { class: "pi-pub-org" }, metaBits.join(" · ")) : null,
    h(
      "p",
      { class: "fine pi-pub-meta" },
      `Generated ${new Date().toLocaleDateString()} · The Language Page, WIDA Data Studio · Data from: ${dates.join("; ") || "no results"} · Source: ${sources.join(", ") || "—"}`,
    ),
  );
}

/** Inline 4-domain horizontal proficiency bar SVG for Student & Family reports. */
export function studentDomainBarsSvg(rec, { labels = null } = {}) {
  const W = 560;
  const rowH = 38;
  const M = { l: 108, r: 96, t: 16, b: 26 };
  const H = M.t + DOMAINS.length * rowH + M.b;
  const plotW = W - M.l - M.r;
  const x = (lv) => M.l + ((Math.max(1, Math.min(6, lv)) - 1) / 5) * plotW;

  const desc = DOMAINS.map((d) => {
    const lv = rec.domains[d]?.level;
    return `${labels?.[d] || d}: ${lv == null ? "not reported" : `${lv.toFixed(1)} ${levelName(lv)}`}`;
  }).join(". ");

  const svg = s(
    "svg",
    {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      class: "pi-chart pi-pub-svg",
      "aria-label": `Domain proficiency levels. ${desc}`,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, "Reported domain proficiency levels (1.0 to 6.0)"),
    s("desc", {}, desc),
  );

  for (let lv = 1; lv <= 6; lv++) {
    svg.append(
      s("line", { x1: x(lv), x2: x(lv), y1: M.t - 4, y2: H - M.b, stroke: "#dfd8c8", "stroke-width": 1 }),
      s("text", { x: x(lv), y: H - 6, class: "pi-axis", "text-anchor": "middle" }, String(lv)),
    );
  }

  DOMAINS.forEach((d, i) => {
    const y = M.t + i * rowH + rowH / 2;
    const sc = rec.domains[d];
    const lv = sc?.level;
    const name = labels?.[d] || d;
    svg.append(
      s("text", { x: M.l - 12, y: y + 4, class: "pi-axis pi-axis-strong", "text-anchor": "end" }, name),
      s("rect", { x: M.l, y: y - 9, width: plotW, height: 18, rx: 9, fill: "#efeae0" }),
    );
    if (lv != null) {
      svg.append(
        s("rect", {
          x: M.l,
          y: y - 9,
          width: Math.max(10, x(lv) - M.l),
          height: 18,
          rx: 9,
          fill: DOMAIN_FILL[d] || "#17324d",
        }),
        s(
          "text",
          { x: W - M.r + 10, y: y + 4, class: "pi-axis pi-axis-strong", "text-anchor": "start" },
          `${lv.toFixed(1)} ${labels ? "" : levelName(lv)}`.trim(),
        ),
      );
    } else {
      svg.append(
        s(
          "text",
          { x: W - M.r + 10, y: y + 4, class: "pi-axis", "text-anchor": "start" },
          sc?.status === "not-assessed" ? "N/A" : "—",
        ),
      );
    }
  });

  return svg;
}

/** Inline SVG showing median and middle-half (Q1-Q3) per domain for one comparable cohort. */
export function classMedianSpreadSvg(cohort) {
  const W = 600;
  const rowH = 42;
  const M = { l: 102, r: 78, t: 18, b: 28 };
  const keys = [...DOMAINS, "Overall"];
  const H = M.t + keys.length * rowH + M.b;
  const plotW = W - M.l - M.r;
  const x = (lv) => M.l + ((Math.max(1, Math.min(6, lv)) - 1) / 5) * plotW;

  const stats = keys.map((k) => {
    const vals = cohort.records
      .map(({ record }) => (k === "Overall" ? record.composites.Overall.level : record.domains[k].level))
      .filter((v) => v != null && Number.isFinite(v));
    return { key: k, q: quartiles(vals) };
  });

  const desc = stats
    .map((st) =>
      st.q
        ? `${st.key}: median ${st.q.median.toFixed(1)}, middle half ${st.q.q1.toFixed(1)} to ${st.q.q3.toFixed(1)}`
        : `${st.key}: no scores`,
    )
    .join(". ");

  const svg = s(
    "svg",
    {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      class: "pi-chart pi-pub-svg",
      "aria-label": `Class median and middle half by domain. ${desc}`,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, "Class median and middle half (Q1 to Q3)"),
    s("desc", {}, desc),
  );

  for (let lv = 1; lv <= 6; lv++) {
    svg.append(
      s("line", { x1: x(lv), x2: x(lv), y1: M.t - 4, y2: H - M.b, stroke: "#dfd8c8", "stroke-width": 1 }),
      s("text", { x: x(lv), y: H - 6, class: "pi-axis", "text-anchor": "middle" }, String(lv)),
    );
  }

  stats.forEach((st, i) => {
    const y = M.t + i * rowH + rowH / 2;
    const fill = DOMAIN_FILL[st.key] || "#17324d";
    svg.append(
      s("text", { x: M.l - 10, y: y + 4, class: "pi-axis pi-axis-strong", "text-anchor": "end" }, st.key),
    );
    if (!st.q) {
      svg.append(s("text", { x: M.l + 8, y: y + 4, class: "pi-axis" }, "No reported scores"));
      return;
    }
    svg.append(
      s("line", { x1: x(st.q.min), x2: x(st.q.max), y1: y, y2: y, stroke: fill, "stroke-width": 2, "stroke-opacity": 0.45 }),
      s("rect", {
        x: x(st.q.q1),
        y: y - 9,
        width: Math.max(4, x(st.q.q3) - x(st.q.q1)),
        height: 18,
        rx: 4,
        fill,
        "fill-opacity": 0.24,
        stroke: fill,
        "stroke-width": 1.8,
      }),
      s("line", { x1: x(st.q.median), x2: x(st.q.median), y1: y - 13, y2: y + 13, stroke: fill, "stroke-width": 3.5 }),
      s("text", { x: W - M.r + 10, y: y + 4, class: "pi-axis pi-axis-strong", "text-anchor": "start" }, `Med ${st.q.median.toFixed(1)}`),
    );
  });

  return svg;
}

/** Stacked horizontal bar SVG of proficiency level bands (1–6) for a cohort's Overall scores. */
export function levelBandBarSvg(cohort) {
  const counts = [0, 0, 0, 0, 0, 0];
  let total = 0;
  for (const { record } of cohort.records) {
    const lv = record.composites.Overall?.level;
    if (lv != null) {
      counts[Math.min(5, Math.max(0, Math.floor(lv) - 1))]++;
      total++;
    }
  }
  if (!total) return null;
  const W = 600;
  const H = 68;
  const desc = counts
    .map((c, i) => (c ? `${BAND_LABELS[i]}: ${c} student${c === 1 ? "" : "s"}` : ""))
    .filter(Boolean)
    .join(", ");

  const svg = s(
    "svg",
    {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      class: "pi-chart pi-pub-svg",
      "aria-label": `Overall proficiency band distribution. ${desc}`,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, "Overall proficiency level distribution"),
    s("desc", {}, desc),
  );

  let cursor = 8;
  const barW = W - 16;
  counts.forEach((c, i) => {
    if (!c) return;
    const w = (c / total) * barW;
    svg.append(
      s("rect", { x: cursor, y: 8, width: Math.max(2, w - 2), height: 28, rx: 4, fill: BAND_COLORS[i] }),
      w >= 34
        ? s(
            "text",
            {
              x: cursor + w / 2,
              y: 26,
              "text-anchor": "middle",
              fill: i >= 4 ? "#ffffff" : "#102836",
              "font-size": 12,
              "font-weight": 700,
            },
            String(c),
          )
        : null,
    );
    cursor += w;
  });

  // Compact legend row underneath
  let lx = 8;
  BAND_LABELS.forEach((lbl, i) => {
    svg.append(
      s("rect", { x: lx, y: 48, width: 10, height: 10, rx: 2, fill: BAND_COLORS[i] }),
      s("text", { x: lx + 14, y: 57, class: "pi-axis", "font-size": 10 }, `${lbl} (${counts[i]})`),
    );
    lx += 98;
  });

  return svg;
}

/** Generate a clean plain-text executive briefing for 1-click Copy (PLC / leadership / teacher notes). */
export function buildExecutiveText({ ws, sum, usage, archetypes }) {
  const brand = ws.state?.reportBrand || {};
  const lines = [
    `WIDA DATA STUDIO — EXECUTIVE CLASS BRIEFING`,
    brand.school ? `School: ${brand.school}${brand.term ? ` · ${brand.term}` : ""}` : "",
    brand.teacher ? `Prepared by: ${brand.teacher}` : "",
    `Generated: ${new Date().toLocaleDateString()} (${ws.mode === "demo" ? "Sample class — fictional data" : "Local class data"})`,
    "",
    `CLASS SNAPSHOT`,
    `- Students on roster: ${sum.total} (${sum.total - sum.missing} with official results; ${sum.multi} with two comparable annual results)`,
    `- Language Page practice: ${usage.totalActivities} logged activities across ${usage.activeStudents} active students (${usage.independentShare == null ? "—" : pct(usage.independentShare)} completed independently)`,
    `- Practice-to-WIDA focus alignment: ${usage.alignmentCounts.aligned} aligned, ${usage.alignmentCounts.partial} building focus, ${usage.alignmentCounts.rebalance} to consider rebalancing`,
    "",
  ].filter((x) => x !== "");

  const top = sum.groups[0];
  if (top) {
    lines.push(
      `PRIMARY COMPARABLE COHORT (${top.type.replaceAll("_", " ")} ${top.year}, ${top.grade == null ? "grade not recorded" : `Grade ${top.grade}`}, n=${top.records.length})`,
    );
    for (const k of [...DOMAINS, "Overall"]) {
      const vals = top.records
        .map(({ record }) => (k === "Overall" ? record.composites.Overall.level : record.domains[k].level))
        .filter((v) => v != null);
      const q = quartiles(vals);
      lines.push(
        `- ${k}: median ${q ? fmt1(q.median) : "—"} (middle half ${q ? `${fmt1(q.q1)}–${fmt1(q.q3)}` : "—"}, n=${vals.length})`,
      );
    }
    lines.push("");
  }

  if (archetypes.groups.length) {
    lines.push("LANGUAGE PROFILE PATTERNS (STRENGTHS-BASED)");
    for (const g of archetypes.groups) {
      lines.push(`- ${g.label}: ${g.count} student${g.count === 1 ? "" : "s"} — ${g.move}`);
    }
    lines.push("");
  }

  lines.push(
    "DATA INTEGRITY NOTE: Official WIDA proficiency levels are grade-specific and never pooled across grades, versions, or the 2025-26 scale reset. Practice counts stay separate from official scores.",
  );
  return lines.join("\n");
}
