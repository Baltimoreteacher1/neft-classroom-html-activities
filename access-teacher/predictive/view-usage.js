// Usage & Practice Intelligence Portal (Overview > Usage & practice, ?tab=usage).
// Surfaces class & student engagement on The Language Page, weekly momentum by domain,
// support-to-independence progression, academic language-use coverage, and Practice-to-WIDA-Need
// alignment — always keeping practice evidence visibly apart from official WIDA scores.
import { activityColumns, DOMAIN_COLORS } from "./charts2.js";
import { h, pct, s, table } from "./dom.js";
import { DOMAIN_CLASS, DOMAIN_FILL, domainIcon, domainTag } from "./domain-style.js";
import { openStudentDrawer } from "./drawer.js";
import { DOMAINS } from "./rules.js";
import { audit } from "./store.js";
import { classUsageReport, usageToCSV } from "./usage-analytics.js";
import { classLivePanel } from "./view-class-live.js";
import { emptyState, explain, sectionHead } from "./view-common.js";

const WINDOWS = [
  { days: 0, label: "All time" },
  { days: 56, label: "Last 8 weeks" },
  { days: 28, label: "Last 4 weeks" },
  { days: 14, label: "Last 14 days" },
];

const ALIGN_FILTERS = [
  { id: "", label: "All students" },
  { id: "rebalance", label: "Consider rebalancing" },
  { id: "aligned", label: "Aligned with focus" },
  { id: "partial", label: "Building focus" },
  { id: "low", label: "Light / no practice" },
];

function opts(ws) {
  ws.sub.usage ||= { days: 0, domain: "", align: "", q: "", sort: "total", dir: "desc" };
  return ws.sub.usage;
}

function downloadCsv(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = h("a", { href: url, download: name, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Paired horizontal bar SVG comparing supported vs independent accuracy and independent share per domain. */
function independenceComparisonFigure(report) {
  const rows = report.domainSupport;
  const W = 640;
  const rowH = 56;
  const M = { l: 108, r: 64, t: 28, b: 28 };
  const H = M.t + rows.length * rowH + M.b;
  const plotW = W - M.l - M.r;
  const x = (share) => M.l + Math.max(0, Math.min(1, share || 0)) * plotW;

  const desc = rows
    .map(
      (r) =>
        `${r.domain}: ${r.count} activities, ${r.independentShare == null ? "no data" : `${Math.round(r.independentShare * 100)}% done on their own`}`,
    )
    .join(". ");

  const svg = s(
    "svg",
    {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      class: "pi-chart pi-usage-svg",
      "aria-label": `Support-to-independence profile by domain. ${desc}`,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, "Support-to-independence profile by domain"),
    s("desc", {}, desc),
  );

  for (const tick of [0, 0.25, 0.5, 0.75, 1]) {
    svg.append(
      s("line", { x1: x(tick), x2: x(tick), y1: M.t - 6, y2: H - M.b, class: "pi-grid" }),
      s(
        "text",
        { x: x(tick), y: H - 6, class: "pi-axis", "text-anchor": "middle" },
        `${Math.round(tick * 100)}%`,
      ),
    );
  }

  rows.forEach((r, i) => {
    const y = M.t + i * rowH + rowH / 2;
    const fill = DOMAIN_FILL[r.domain] || "#17324d";
    const share = r.independentShare ?? 0;
    svg.append(
      s(
        "text",
        { x: M.l - 12, y: y + 4, class: "pi-axis pi-axis-strong", "text-anchor": "end" },
        r.domain,
      ),
      s("rect", {
        x: M.l,
        y: y - 10,
        width: plotW,
        height: 20,
        rx: 10,
        fill: "#ebe5d7",
      }),
      r.count > 0
        ? s("rect", {
            x: M.l,
            y: y - 10,
            width: Math.max(6, share * plotW),
            height: 20,
            rx: 10,
            fill,
          })
        : null,
      s(
        "text",
        { x: W - M.r + 10, y: y + 4, class: "pi-axis pi-axis-strong", "text-anchor": "start" },
        r.independentShare == null ? "—" : `${Math.round(share * 100)}%`,
      ),
    );
  });

  const highest = [...rows]
    .filter((r) => r.independentShare != null)
    .sort((a, b) => b.independentShare - a.independentShare)[0];
  const lowest = [...rows]
    .filter((r) => r.independentShare != null)
    .sort((a, b) => a.independentShare - b.independentShare)[0];
  const reading = highest
    ? `Students complete the largest share of practice independently in ${highest.domain} (${Math.round(highest.independentShare * 100)}%)${lowest && lowest.domain !== highest.domain ? ` and rely on scaffolds most often in ${lowest.domain} (${Math.round(lowest.independentShare * 100)}% independent)` : ""}.`
    : "No practice activities are logged in this window yet.";

  const alt = table(
    "Practice independence and accuracy by domain",
    ["Domain", "Activities", "Independent share", "Avg. with support", "Avg. on own"],
    rows.map((r) => [
      r.domain,
      String(r.count),
      r.independentShare == null ? "—" : pct(r.independentShare),
      pct(r.supportedMean),
      pct(r.independentMean),
    ]),
  );

  return h(
    "figure",
    { class: "pi-figure" },
    h("figcaption", { class: "pi-figure-q" }, "How much practice is completed independently?"),
    svg,
    h("p", { class: "pi-figure-reading" }, reading),
    h("details", { class: "pi-more" }, h("summary", {}, "Show this as a table"), alt),
  );
}

/** Academic Language-Use coverage bars (Narrate, Inform, Explain, Argue) + receptive subskills. */
function languageUsePanel(report) {
  const maxUse = Math.max(1, ...report.useCoverage.map((u) => u.count));
  const useBars = h(
    "ul",
    { class: "pi-use-bars", "aria-label": "Practice by Key Language Use" },
    report.useCoverage.map((u) =>
      h(
        "li",
        { class: "pi-use-bar-row" },
        h("span", { class: "pi-use-name" }, u.use),
        h(
          "span",
          { class: "pi-use-track", "aria-hidden": "true" },
          h("span", {
            class: "pi-use-fill",
            style: `width:${Math.round((u.count / maxUse) * 100)}%`,
          }),
        ),
        h("strong", { class: "pi-use-val" }, `${u.count} (${Math.round(u.share * 100)}%)`),
      ),
    ),
  );

  const skillList = report.skills.length
    ? table(
        "Receptive practice subskills (Listening & Reading)",
        ["Subskill", "Domains", "Items", "Accuracy"],
        report.skills.slice(0, 8).map((sk) => [
          sk.skill,
          sk.domains.join(", "),
          String(sk.n),
          sk.rate == null ? "—" : pct(sk.rate),
        ]),
      )
    : h("p", { class: "fine" }, "Subskill logs appear as students complete Listening and Reading practice.");

  return h(
    "div",
    { class: "pi-grid-2" },
    h(
      "section",
      { class: "pi-card" },
      h("h3", {}, "Key Language Use balance"),
      h(
        "p",
        { class: "fine" },
        "How logged Language Page activities distribute across WIDA's four Key Language Uses.",
      ),
      useBars,
    ),
    h(
      "section",
      { class: "pi-card" },
      h("h3", {}, "Receptive skill signals"),
      h(
        "p",
        { class: "fine" },
        "Lowest-accuracy comprehension skills appear first to guide mini-lessons.",
      ),
      skillList,
    ),
  );
}

/** Practice-to-WIDA-Need alignment summary strip. */
function alignmentCallout(ws, report) {
  const c = report.alignmentCounts;
  const chips = [
    { id: "aligned", count: c.aligned, label: "Aligned with WIDA focus", tone: "is-ok" },
    { id: "partial", count: c.partial, label: "Building focus (20–29%)", tone: "is-info" },
    { id: "rebalance", count: c.rebalance, label: "Consider rebalancing (<20%)", tone: "is-warn" },
    { id: "low", count: c.light + c.none, label: "Light / no practice yet", tone: "is-muted" },
  ];
  const o = opts(ws);

  return h(
    "section",
    { class: "pi-card pi-align-card", "aria-labelledby": "piAlignTitle" },
    h("div", { class: "pi-card-head" }, h("h3", { id: "piAlignTitle" }, "Practice-to-WIDA-Need Alignment")),
    h(
      "p",
      { class: "fine" },
      "Compares each student's lowest reported WIDA domain beside where their Language Page practice time actually goes. Official scores and practice counts stay strictly separate.",
    ),
    h(
      "div",
      { class: "pi-align-grid" },
      chips.map((ch) =>
        h(
          "button",
          {
            type: "button",
            class: `pi-align-stat ${ch.tone}${o.align === ch.id ? " is-selected" : ""}`,
            "aria-pressed": String(o.align === ch.id),
            on: {
              click: () => {
                o.align = o.align === ch.id ? "" : ch.id;
                ws.rerender();
              },
            },
          },
          h("strong", {}, String(ch.count)),
          h("span", {}, ch.label),
        ),
      ),
    ),
    report.fadeStudents.length
      ? h(
          "p",
          { class: "pi-usage-callout" },
          h("strong", {}, "Ready to fade scaffolds: "),
          `${report.fadeStudents.length} student${report.fadeStudents.length === 1 ? "" : "s"} (${report.fadeStudents.slice(0, 5).map((r) => r.name).join(", ")}${report.fadeStudents.length > 5 ? ` +${report.fadeStudents.length - 5} more` : ""}) average ≥75% with supports in a domain where independent evidence is still building.`,
        )
      : null,
  );
}

function sortRows(rows, { sort, dir }) {
  const m = dir === "asc" ? 1 : -1;
  const val = (r) => {
    switch (sort) {
      case "name":
        return r.name.toLowerCase();
      case "total":
        return r.total;
      case "indep":
        return r.independentShare ?? -1;
      case "focusShare":
        return r.focusShare ?? -1;
      case "last":
        return r.last ? r.last.getTime() : 0;
      case "align":
        return { rebalance: 4, none: 3, light: 2, partial: 1, aligned: 0, "no-score": -1 }[r.alignment.id] ?? 0;
      default:
        return r.total;
    }
  };
  return [...rows].sort((a, b) => {
    const x = val(a);
    const y = val(b);
    return (x < y ? -1 : x > y ? 1 : 0) * m || a.name.localeCompare(b.name);
  });
}

function ledgerTable(ws, report, o) {
  const q = (o.q || "").trim().toLowerCase();
  const filtered = report.rows.filter((r) => {
    if (q && !r.name.toLowerCase().includes(q)) return false;
    if (o.align === "low") return r.alignment.id === "light" || r.alignment.id === "none";
    if (o.align && r.alignment.id !== o.align) return false;
    return true;
  });
  const sorted = sortRows(filtered, o);

  const cols = [
    { key: "name", label: "Student" },
    { key: "total", label: "Activities" },
    { key: "last", label: "Last active" },
    { key: "indep", label: "On own" },
    { key: "focusShare", label: "WIDA focus & share" },
    { key: "align", label: "Alignment" },
  ];

  const th = (c) => {
    const on = o.sort === c.key;
    return h(
      "th",
      { scope: "col", "aria-sort": on ? (o.dir === "asc" ? "ascending" : "descending") : "none" },
      h(
        "button",
        {
          type: "button",
          class: "pi-gl-sort",
          on: {
            click: () => {
              o.dir = on ? (o.dir === "asc" ? "desc" : "asc") : c.key === "name" ? "asc" : "desc";
              o.sort = c.key;
              ws.rerender();
            },
          },
        },
        c.label,
        h("span", { class: "pi-gl-sort-ico", "aria-hidden": "true" }, on ? (o.dir === "asc" ? "↑" : "↓") : "↕"),
      ),
    );
  };

  const statusTone = (id) =>
    id === "aligned"
      ? "is-ok"
      : id === "rebalance"
        ? "is-warn"
        : id === "partial"
          ? "is-info"
          : "is-muted";

  const makeGroupFromFiltered = () => {
    if (!sorted.length) return;
    const label = `Usage focus (${sorted.length} students, ${new Date(ws.today).toISOString().slice(0, 10)})`;
    ws.state.groups = {
      ...(ws.state.groups || {}),
      [`g-usage-${Date.now().toString(36)}`]: {
        name: label,
        members: sorted.map((r) => r.id),
        approvedAt: new Date().toISOString(),
        source: "usage",
      },
    };
    ws.save();
    ws.announce(`Saved group "${label}" with ${sorted.length} students.`);
  };

  return h(
    "section",
    { class: "pi-card", "aria-labelledby": "piUsageLedgerT" },
    h(
      "div",
      { class: "pi-usage-ledger-head" },
      h("h3", { id: "piUsageLedgerT" }, `Student engagement ledger (${sorted.length} of ${report.totalStudents})`),
      h(
        "div",
        { class: "pi-row no-print" },
        h(
          "button",
          {
            type: "button",
            class: "btn small ghost",
            disabled: !sorted.length,
            on: { click: makeGroupFromFiltered },
          },
          "Save filtered as group",
        ),
        h(
          "button",
          {
            type: "button",
            class: "btn small ghost",
            "data-usage-csv": "",
            on: {
              click: () => {
                audit("export-csv", { type: "usage", mode: ws.mode, records: report.rows.length });
                downloadCsv(
                  `${ws.mode === "demo" ? "synthetic-" : ""}wida-usage-${new Date().toISOString().slice(0, 10)}.csv`,
                  usageToCSV(report),
                );
                ws.announce("Usage CSV downloaded.");
              },
            },
          },
          "Export CSV",
        ),
        h(
          "button",
          {
            type: "button",
            class: "btn small",
            on: {
              click: () => {
                ws.sub.report = "usage";
                ws.go("reports");
              },
            },
          },
          "Printable usage report",
        ),
      ),
    ),
    h(
      "div",
      { class: "pi-gl-filters no-print", role: "group", "aria-label": "Filter student engagement" },
      h(
        "label",
        { class: "pi-field", for: "piUsageSearch" },
        h("span", {}, "Search student"),
        h("input", {
          id: "piUsageSearch",
          type: "search",
          value: o.q,
          placeholder: "Filter by name…",
          on: {
            input: (e) => {
              o.q = e.target.value;
              ws.rerender();
              const el = document.getElementById("piUsageSearch");
              if (el) {
                el.focus();
                el.setSelectionRange(el.value.length, el.value.length);
              }
            },
          },
        }),
      ),
      h(
        "label",
        { class: "pi-field", for: "piUsageAlign" },
        h("span", {}, "Alignment"),
        h(
          "select",
          {
            id: "piUsageAlign",
            on: {
              change: (e) => {
                o.align = e.target.value;
                ws.rerender();
              },
            },
          },
          ALIGN_FILTERS.map((f) => h("option", { value: f.id, selected: o.align === f.id }, f.label)),
        ),
      ),
    ),
    sorted.length
      ? h(
          "div",
          { class: "pi-table-wrap", role: "region", "aria-labelledby": "piUsageLedgerT", tabindex: "0" },
          h(
            "table",
            { class: "pi-table pi-usage-table" },
            h("caption", { class: "visually-hidden" }, "Student engagement and WIDA focus alignment"),
            h(
              "thead",
              {},
              h("tr", {}, cols.map(th), h("th", { scope: "col" }, "Domain mix (L · S · R · W)")),
            ),
            h(
              "tbody",
              {},
              sorted.map((r) =>
                h(
                  "tr",
                  { "data-usage-student": r.id },
                  h(
                    "th",
                    { scope: "row" },
                    h(
                      "button",
                      {
                        type: "button",
                        class: "linkish pi-gl-name",
                        on: { click: () => openStudentDrawer(ws, r.id) },
                      },
                      r.name,
                    ),
                  ),
                  h("td", { class: "pi-num" }, String(r.total)),
                  h(
                    "td",
                    {},
                    r.last
                      ? r.daysSince === 0
                        ? "Today"
                        : r.daysSince === 1
                          ? "Yesterday"
                          : `${r.daysSince}d ago`
                      : "Not yet",
                  ),
                  h("td", { class: "pi-num" }, r.independentShare == null ? "—" : pct(r.independentShare)),
                  h(
                    "td",
                    {},
                    r.focus
                      ? h(
                          "span",
                          { class: "pi-usage-focus-cell" },
                          domainTag(r.focus.domain, `${r.focus.domain} ${r.focus.level?.toFixed(1) ?? ""}`),
                          h(
                            "span",
                            { class: "fine" },
                            r.focusShare == null ? " · 0%" : ` · ${Math.round(r.focusShare * 100)}% of practice`,
                          ),
                        )
                      : h("span", { class: "fine" }, "No WIDA profile"),
                  ),
                  h(
                    "td",
                    {},
                    h(
                      "span",
                      { class: `pi-chip pi-align-pill ${statusTone(r.alignment.id)}`, title: r.alignment.note },
                      r.alignment.label,
                    ),
                  ),
                  h(
                    "td",
                    { class: "pi-num pi-usage-mix" },
                    DOMAINS.map((d) =>
                      h(
                        "span",
                        {
                          class: `pi-mix-dot ${DOMAIN_CLASS[d]}`,
                          title: `${d}: ${r.byDomain[d] || 0} activities`,
                        },
                        `${d[0]}:${r.byDomain[d] || 0}`,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        )
      : h("p", { class: "pi-note" }, "No students match the current usage filters."),
  );
}

export function renderUsage(ws) {
  if (!ws.students.length) return emptyState(ws);
  const o = opts(ws);
  const report = classUsageReport(ws.students, {
    days: o.days,
    today: ws.today,
    domain: o.domain,
  });

  const momentumText =
    report.momentumPct == null
      ? `${report.activeWeeks} active week${report.activeWeeks === 1 ? "" : "s"}`
      : `${report.momentumPct > 0 ? "+" : ""}${report.momentumPct}% vs prior 4 wks`;

  return h(
    "div",
    { class: "pi-stack pi-usage-view", "data-view": "usage" },
    sectionHead(
      "Usage & practice intelligence",
      "Track weekly Language Page activity, scaffold fade to independence, and whether practice aligns with each student's WIDA focus domain.",
      h(
        "button",
        {
          type: "button",
          class: "btn small",
          on: {
            click: () => {
              ws.sub.report = "usage";
              ws.go("reports");
            },
          },
        },
        "Open usage report",
      ),
    ),
    h(
      "div",
      { class: "pi-usage-toolbar no-print", role: "group", "aria-label": "Usage filters" },
      h(
        "div",
        { class: "pi-seg", role: "group", "aria-label": "Time window" },
        WINDOWS.map((w) =>
          h(
            "button",
            {
              type: "button",
              class: `btn small${o.days === w.days ? " is-on" : ""}`,
              "aria-pressed": String(o.days === w.days),
              "data-usage-window": String(w.days),
              on: {
                click: () => {
                  o.days = w.days;
                  ws.rerender();
                },
              },
            },
            w.label,
          ),
        ),
      ),
      h(
        "div",
        { class: "pi-seg", role: "group", "aria-label": "Domain filter" },
        [["", "All domains"], ...DOMAINS.map((d) => [d, d])].map(([val, lbl]) =>
          h(
            "button",
            {
              type: "button",
              class: `btn small${o.domain === val ? " is-on" : ""}`,
              "aria-pressed": String(o.domain === val),
              on: {
                click: () => {
                  o.domain = val;
                  ws.rerender();
                },
              },
            },
            val ? domainIcon(val, 15) : null,
            lbl,
          ),
        ),
      ),
    ),
    h(
      "section",
      { class: "pi-kpi-strip pi-usage-kpis", "aria-label": "Usage headline metrics" },
      h(
        "div",
        { class: "pi-kpi-card is-summary" },
        h("span", { class: "pi-kpi-label" }, "Total activities"),
        h("div", { class: "pi-kpi-big" }, h("strong", {}, String(report.totalActivities))),
        h("p", { class: "pi-kpi-sub" }, momentumText),
      ),
      h(
        "div",
        { class: "pi-kpi-card" },
        h("span", { class: "pi-kpi-label" }, "Active students"),
        h(
          "div",
          { class: "pi-kpi-big" },
          h("strong", {}, String(report.activeStudents)),
          h("span", {}, `/ ${report.totalStudents}`),
        ),
        h("p", { class: "pi-kpi-sub" }, `${report.activeRecent} active in last 14 days`),
      ),
      h(
        "div",
        { class: "pi-kpi-card" },
        h("span", { class: "pi-kpi-label" }, "Completed independently"),
        h(
          "div",
          { class: "pi-kpi-big" },
          h("strong", {}, report.independentShare == null ? "—" : pct(report.independentShare)),
        ),
        h("p", { class: "pi-kpi-sub" }, "Without sentence frames or word banks"),
      ),
      h(
        "div",
        { class: "pi-kpi-card" },
        h("span", { class: "pi-kpi-label" }, "Aligned to WIDA focus"),
        h(
          "div",
          { class: "pi-kpi-big" },
          h("strong", {}, String(report.alignmentCounts.aligned)),
          h("span", {}, `of ${report.totalStudents}`),
        ),
        h(
          "p",
          { class: "pi-kpi-sub" },
          report.alignmentCounts.rebalance
            ? `${report.alignmentCounts.rebalance} to consider rebalancing`
            : "Strong focus balance",
        ),
      ),
    ),
    alignmentCallout(ws, report),
    h(
      "div",
      { class: "pi-grid-2" },
      h(
        "section",
        { class: "pi-card" },
        h("h3", {}, "Weekly practice volume by domain"),
        report.weeks.length
          ? h(
              "div",
              { class: "pi-scroll", role: "region", tabindex: "0", "aria-label": "Weekly practice chart" },
              activityColumns({
                title: "Class practice activities per week by domain",
                weeks: report.weeks,
                domains: o.domain ? [o.domain] : DOMAINS,
              }),
            )
          : h("p", { class: "pi-note" }, "No practice activities logged in this time window."),
        h(
          "ul",
          { class: "pi-usage-legend", "aria-label": "Domain totals" },
          DOMAINS.map((d) =>
            h(
              "li",
              { style: `--dc:${DOMAIN_COLORS[d]}` },
              h("span", { class: "pi-legend-dot", "aria-hidden": "true" }),
              `${d}: ${report.byDomain[d] || 0}`,
            ),
          ),
        ),
      ),
      h("section", { class: "pi-card" }, independenceComparisonFigure(report)),
    ),
    languageUsePanel(report),
    ledgerTable(ws, report, o),
    h(
      "details",
      { class: "pi-card pi-more" },
      h("summary", {}, "Connected live Language Page class telemetry"),
      classLivePanel(ws),
    ),
    explain({
      summary:
        "This portal tracks classroom practice on The Language Page side by side with each student's WIDA domain focus so you can spot engagement gaps and adjust supports early.",
      uncertain:
        "Practice logs are classroom activity counts, not standardized WIDA proficiency levels. They are never converted into ACCESS scores or used to predict official test results.",
      act: "Filter by 'Consider rebalancing' to find active learners whose practice is concentrated outside their lowest reported domain, or check 'Ready to fade scaffolds' to plan an independent check.",
    }),
  );
}
