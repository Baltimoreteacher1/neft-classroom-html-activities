// Growth > Reliable change radar. Answers: "Which score changes are bigger than measurement error?"
// Scale scores only, from the reported SEM. Built on flagship-change.js (pure, tested).
import { h, s } from "./dom.js";
import { openStudentDrawer } from "./drawer.js";
import { radar, SPANS, STATUS_TEXT } from "./flagship-change.js";
import { DOMAINS } from "./rules.js";
import { emptyState, explain, kpi, sectionHead } from "./view-common.js";

const SYMBOL = { up: "▲", down: "▼", noise: "●", untested: "◆", unavailable: "–" };
const signed = (x) => (x == null ? "" : `${x < 0 ? "−" : "+"}${Math.abs(Math.round(x))}`);

function opts(ws) {
  ws.sub.radar ||= { domain: "Writing", span: "span", strict: false };
  return ws.sub.radar;
}

const niceTicks = (lo, hi) => {
  const raw = (hi - lo) / 5;
  const step = [10, 20, 25, 50, 100].find((x) => x >= raw) || 200;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
  return out;
};

function marker(status, x, y) {
  const cls = `fl-mark is-${status}`;
  if (status === "up") return s("path", { class: cls, d: `M${x},${y - 7}L${x + 7},${y + 6}L${x - 7},${y + 6}Z` });
  if (status === "down") return s("path", { class: cls, d: `M${x},${y + 7}L${x + 7},${y - 6}L${x - 7},${y - 6}Z` });
  if (status === "untested") return s("path", { class: cls, d: `M${x},${y - 7}L${x + 7},${y}L${x},${y + 7}L${x - 7},${y}Z` });
  return s("circle", { class: cls, cx: x, cy: y, r: 6 });
}

/** Forest plot: one row per student, the dot is the change, the bar is the 95% measurement-error range. */
export function changeChart(rows, domain, z) {
  const items = rows.map((r) => ({ name: r.name, c: r.cells[domain] })).filter((x) => x.c.change != null);
  items.sort((a, b) => b.c.change - a.c.change);
  const W = 640;
  const L = 112;
  const R = 16;
  const rowH = 28;
  const T = 30;
  const lo = Math.min(0, ...items.map((x) => x.c.band?.[0] ?? x.c.change)) - 10;
  const hi = Math.max(0, ...items.map((x) => x.c.band?.[1] ?? x.c.change)) + 10;
  const X = (v) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const H = T + items.length * rowH + 50;
  const kids = [
    s("title", {}, `Change in ${domain} scale score for each student, with the measurement-error range`),
    ...niceTicks(lo, hi).map((t) => [
      s("line", { class: "pi-grid", x1: X(t), x2: X(t), y1: T - 8, y2: H - 40 }),
      s("text", { class: "pi-axis", x: X(t), y: H - 28, "text-anchor": "middle" }, String(t)),
    ]),
    s("line", { class: "fl-zero", x1: X(0), x2: X(0), y1: T - 8, y2: H - 40 }),
    s("text", { class: "pi-axis", x: X(0), y: 14, "text-anchor": "middle" }, "no change"),
    s("text", { class: "pi-axis", x: (L + W - R) / 2, y: H - 6, "text-anchor": "middle" }, "Change in scale points"),
  ];
  items.forEach(({ name, c }, i) => {
    const y = T + i * rowH + rowH / 2;
    kids.push(s("text", { class: "pi-axis fl-name", x: L - 8, y: y + 4, "text-anchor": "end" }, name));
    if (c.band)
      kids.push(s("line", { class: `fl-bar is-${c.status}`, x1: X(c.band[0]), x2: X(c.band[1]), y1: y, y2: y }),
        s("line", { class: `fl-bar is-${c.status}`, x1: X(c.band[0]), x2: X(c.band[0]), y1: y - 5, y2: y + 5 }),
        s("line", { class: `fl-bar is-${c.status}`, x1: X(c.band[1]), x2: X(c.band[1]), y1: y - 5, y2: y + 5 }));
    kids.push(marker(c.status, X(c.change), y));
  });
  return s("svg", { class: "pi-chart fl-chart", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Reliable change chart for ${domain}. The table below gives the same numbers.` }, kids);
}

const legend = () =>
  h("ul", { class: "fl-legend", "aria-label": "How to read the marks" },
    ["up", "noise", "down", "untested"].map((k) =>
      h("li", {}, h("span", { class: `fl-key is-${k}`, "aria-hidden": "true" }, SYMBOL[k]), ` ${STATUS_TEXT[k]}`)),
    h("li", {}, "Bar: 95% measurement-error range. A bar that crosses “no change” cannot be told from noise."));

function controls(ws, o) {
  const pick = (key, label, choices) =>
    h("label", { class: "fl-field" }, h("span", {}, label),
      h("select", { on: { change: (e) => ((o[key] = e.target.value), ws.rerender()) } },
        Object.entries(choices).map(([v, t]) => h("option", { value: v, selected: o[key] === v }, t))));
  return h("div", { class: "fl-controls pi-card" },
    pick("domain", "Domain", Object.fromEntries(DOMAINS.map((d) => [d, d]))),
    pick("span", "Compare", SPANS),
    h("label", { class: "fl-check" },
      h("input", { type: "checkbox", checked: o.strict, on: { change: (e) => ((o.strict = e.target.checked), ws.rerender()) } }),
      h("span", {}, "Strict mode: adjust for looking at four domains")));
}

function summary(sum, d, z, strict) {
  const x = sum.byDomain[d];
  const head = x.tested
    ? `${x.up} of ${x.tested} students grew beyond noise in ${d}.`
    : `No ${d} change can be tested yet.`;
  return h("div", { class: "fl-sum" },
    h("p", { class: "fl-lead", role: "status" }, head),
    h("div", { class: "pi-kpis" },
      kpi("Grew beyond noise", String(x.up), x.share ? `${Math.round(x.share.lo * 100)}% to ${Math.round(x.share.hi * 100)}% of the class (95% range)` : ""),
      kpi("Within noise", String(x.noise), "Real change is possible; this test cannot see it"),
      kpi("Fell beyond noise", String(x.down), x.down ? "Check the entry first" : "None"),
      kpi("Smallest change one student can show", x.mdc ? `${Math.round(x.mdc)} pts` : "—", `${strict ? "Strict, " : ""}z = ${z.toFixed(2)} × the typical error in a change`)),
    x.unavailable || x.untested
      ? h("p", { class: "pi-note" }, `${x.unavailable} student${x.unavailable === 1 ? " has" : "s have"} no comparable pair and ${x.untested} ${x.untested === 1 ? "has" : "have"} no reported SEM, so they are not counted above.`)
      : null);
}

function matrix(ws, data) {
  const cellText = (c) => (c.change == null ? `${SYMBOL[c.status]} ${STATUS_TEXT[c.status]}` : `${SYMBOL[c.status]} ${signed(c.change)} · ${STATUS_TEXT[c.status]}`);
  return h("div", { class: "pi-table-wrap", role: "region", "aria-label": "Change by student and domain", tabindex: "0" },
    h("table", { class: "pi-table fl-table" },
      h("caption", {}, "Change by student and domain (scale points)"),
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Student"), data.domains.map((d) => h("th", { scope: "col" }, d)))),
      h("tbody", {}, data.rows.map((r) =>
        h("tr", {},
          h("th", { scope: "row" }, h("button", { type: "button", class: "linkish fl-link", on: { click: () => openStudentDrawer(ws, r.id) } }, r.name)),
          data.domains.map((d) => {
            const c = r.cells[d];
            return h("td", { class: `fl-cell is-${c.status}`, title: c.reason || c.note || "" }, cellText(c), c.note ? h("span", { class: "fl-sub" }, c.note) : null);
          }))))));
}

function cautions(data) {
  const sm = data.summary;
  return h("section", { class: "pi-card pi-callout is-limits", "aria-labelledby": "flCaution" },
    h("h3", { class: "pi-h", id: "flCaution" }, "Before you act on a flag"),
    h("ul", {},
      h("li", {}, `This view tests ${sm.tested} student-and-domain changes. Even if no one had changed, about ${sm.chanceFlags.toFixed(1)} would show as “grew” or “fell” by chance${data.strict ? " (strict mode)" : ""}. Strict mode widens every bar to account for that.`),
      h("li", {}, "“Within noise” does not mean “did not grow”. It means two scores this far apart could come from the same true level."),
      h("li", {}, "Scores before and after the 2025-26 scale reset are never compared. Results here describe measurement error only, not why a score moved."),
      h("li", {}, "Exploratory: use it to decide where to look, not as a reportable finding.")),
    sm.checks.length
      ? h("div", {}, h("h4", {}, "Check this score"), h("ul", { class: "fl-checks" }, sm.checks.map((c) => h("li", {}, h("strong", {}, `${c.name}, ${c.domain}. `), c.msg))))
      : h("p", { class: "pi-note" }, "No score looks odd enough to recheck."));
}

export function renderRadar(ws) {
  if (!ws.students.length) return emptyState(ws);
  const o = opts(ws);
  const data = radar(ws.students, { span: o.span, strict: o.strict });
  return h("div", { class: "pi-stack fl-root", "data-view": "radar" },
    sectionHead("Reliable change radar", "Which score changes are bigger than measurement error? Scale scores only; proficiency levels are never used here."),
    h("p", { class: "pi-chip is-experimental" }, "Exploratory"),
    controls(ws, o),
    summary(data.summary, o.domain, data.z, o.strict),
    h("section", { class: "pi-card", "aria-labelledby": "flChartH" },
      h("h3", { class: "pi-h", id: "flChartH" }, `${o.domain}: change for each student`),
      h("div", { class: "fl-chart-wrap", role: "region", "aria-label": `${o.domain} change chart (scrolls sideways on small screens)`, tabindex: "0" }, changeChart(data.rows, o.domain, data.z)), legend()),
    explain({
      summary: "A dot is how far a student’s scale score moved. The bar is the range that measurement error alone could explain. If the bar clears “no change”, the move is larger than noise.",
      how: h("p", {}, "Change = later scale score − earlier scale score. Error in the change = √(SEM₁² + SEM₂²) from the reported SEMs. A change is beyond noise when |change| ÷ error exceeds 1.96 (the reliable change index of Jacobson and Truax). Strict mode uses the Bonferroni-adjusted value for four domains."),
      uncertain: "The SEM is the test’s reported error, not each child’s own. Short gaps between tests and a student’s day-to-day state add noise it does not measure.",
      act: "Start with students whose bars clear “no change” downward, after you check the entry. Re-test or collect classroom evidence for students inside the noise.",
    }),
    h("section", { class: "pi-card", "aria-labelledby": "flTableH" }, h("h3", { class: "pi-h", id: "flTableH" }, "All domains"), matrix(ws, data)),
    cautions(data));
}
