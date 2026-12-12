// Cohort & Domain Diagnostics Lab (Growth > Cohort & domain lab, ?tab=cohorts).
// Four high-leverage analytical views built on pure tested logic (cohort-analytics.js):
//   1. Language profile archetypes (Balanced / Receptive-leading / Oral-leading / Literacy-leading / Single-domain)
//   2. SEM-aware Scale-Score Velocity Quadrant & Leaderboard (never crosses the 2025-26 scale reset)
//   3. Configurable State/District Target & Exit Distance planner (planning only; never supplies or decides exit)
//   4. Side-by-side 2-3 student comparison across domains, scale scores with ±SEM, composites & practice.
import {
  classArchetypes,
  compareStudents,
  scaleVelocity,
  thresholdDistance,
} from "./cohort-analytics.js";
import { fmt1, h, pct, s, table } from "./dom.js";
import { DOMAIN_FILL, domainIcon, domainTag } from "./domain-style.js";
import { levelStyle, openStudentDrawer } from "./drawer.js";
import { COMPOSITE_INFO, COMPOSITES, DOMAINS, SCALE_RESET_YEAR } from "./rules.js";
import { emptyState, explain, sectionHead, subnav } from "./view-common.js";

function opts(ws) {
  ws.sub.cohorts ||= {
    view: "archetypes",
    arch: "",
    velDomain: "Speaking",
    overallTarget: 4.5,
    domainFloor: "",
    compareIds: ws.students.slice(0, 2).map((x) => x.id),
  };
  return ws.sub.cohorts;
}

const studentLink = (ws, st) =>
  h(
    "button",
    {
      type: "button",
      class: "linkish pi-gl-name",
      on: { click: () => openStudentDrawer(ws, st.id) },
    },
    st.name,
  );

/* ── 1. Profile Archetypes ─────────────────────────────────────────────────────────────── */
function archetypesView(ws, o) {
  const data = classArchetypes(ws.students);
  if (!data.total) return h("p", { class: "pi-note" }, "No official results on file to classify profiles yet.");

  const picked = o.arch ? data.groups.find((g) => g.id === o.arch) : null;
  const shownRows = picked ? picked.members : data.rows;

  const saveGroup = (grp) => {
    const label = `${grp.label} (${grp.count} students)`;
    ws.state.groups = {
      ...(ws.state.groups || {}),
      [`g-arch-${grp.id}-${Date.now().toString(36)}`]: {
        name: label,
        members: grp.members.map((m) => m.student.id),
        approvedAt: new Date().toISOString(),
        source: "archetype",
      },
    };
    ws.save();
    ws.announce(`Saved temporary group "${label}" on this device.`);
  };

  return h(
    "div",
    { class: "pi-stack" },
    h(
      "div",
      { class: "pi-arch-grid", role: "group", "aria-label": "Language profile patterns" },
      data.groups.map((g) =>
        h(
          "article",
          { class: `pi-card pi-arch-card${o.arch === g.id ? " is-selected" : ""}` },
          h(
            "div",
            { class: "pi-arch-top" },
            h("strong", { class: "pi-arch-count" }, String(g.count)),
            h("h3", {}, g.label),
          ),
          h("p", { class: "fine" }, g.summary),
          h("p", { class: "pi-arch-move" }, h("strong", {}, "Instructional bridge: "), g.move),
          h(
            "div",
            { class: "pi-row" },
            h(
              "button",
              {
                type: "button",
                class: `btn small${o.arch === g.id ? " is-on" : " ghost"}`,
                "aria-pressed": String(o.arch === g.id),
                on: {
                  click: () => {
                    o.arch = o.arch === g.id ? "" : g.id;
                    ws.rerender();
                  },
                },
              },
              o.arch === g.id ? "Showing these students" : `Filter (${g.count})`,
            ),
            h(
              "button",
              {
                type: "button",
                class: "btn small ghost",
                on: { click: () => saveGroup(g) },
              },
              "Save as group",
            ),
          ),
        ),
      ),
    ),
    h(
      "section",
      { class: "pi-card", "aria-labelledby": "piArchTableT" },
      h(
        "h3",
        { id: "piArchTableT" },
        picked ? `${picked.label} (${shownRows.length})` : `All student domain profiles (${shownRows.length})`,
      ),
      h(
        "div",
        { class: "pi-table-wrap", role: "region", "aria-labelledby": "piArchTableT", tabindex: "0" },
        h(
          "table",
          { class: "pi-table" },
          h("caption", { class: "visually-hidden" }, "Student profile archetypes and domain levels"),
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              ["Student", "Pattern", ...DOMAINS, "Spread", "Strongest → Focus"].map((c) =>
                h("th", { scope: "col" }, c),
              ),
            ),
          ),
          h(
            "tbody",
            {},
            shownRows.map((r) =>
              h(
                "tr",
                {},
                h("th", { scope: "row" }, studentLink(ws, r.student)),
                h("td", {}, r.archetype.label),
                ...DOMAINS.map((d) =>
                  h(
                    "td",
                    { class: "pi-num pi-gl-lv", style: levelStyle(r.levels[d]) },
                    fmt1(r.levels[d]),
                  ),
                ),
                h("td", { class: "pi-num" }, r.spread == null ? "—" : r.spread.toFixed(1)),
                h(
                  "td",
                  {},
                  r.highest && r.lowest && r.highest !== r.lowest
                    ? `${r.highest} → ${r.lowest}`
                    : "Balanced",
                ),
              ),
            ),
          ),
        ),
      ),
    ),
    explain({
      summary:
        "Profile patterns describe the shape of each student's four domain levels — never ability or risk — so you can design targeted cross-domain bridges (such as moving strong spoken ideas into writing).",
      uncertain:
        "Small domain differences may fall within measurement error. Confirm every instructional grouping with fresh classroom work samples.",
    }),
  );
}

/* ── 2. SEM-Aware Scale Velocity Quadrant ──────────────────────────────────────────────── */
function velocityChart(vel) {
  const W = 660;
  const H = 300;
  const M = { l: 64, r: 28, t: 24, b: 48 };
  const xs = vel.rows.map((r) => r.fromScale);
  const ys = vel.rows.map((r) => r.scaleChange);
  const minX = Math.floor((Math.min(...xs) - 15) / 20) * 20;
  const maxX = Math.ceil((Math.max(...xs) + 15) / 20) * 20;
  const maxAbsY = Math.max(40, ...ys.map((y) => Math.abs(y)), (vel.typicalMargin || 30) + 12);
  const boundY = Math.ceil(maxAbsY / 20) * 20;
  const x = (v) => M.l + ((v - minX) / Math.max(1, maxX - minX)) * (W - M.l - M.r);
  const y = (v) => M.t + ((boundY - v) / (2 * boundY)) * (H - M.t - M.b);

  const desc = `${vel.domain} scale-score change for ${vel.n} students on the same scale. Median change ${vel.medianChange > 0 ? "+" : ""}${Math.round(vel.medianChange)} points. ${vel.gains} gains and ${vel.drops} drops larger than the combined margin of error.`;
  const svg = s(
    "svg",
    {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      class: "pi-chart pi-vel-svg",
      "aria-label": `${vel.domain} scale-score velocity plot. ${desc}`,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, `${vel.domain} scale-score velocity`),
    s("desc", {}, desc),
  );

  // Shaded measurement-error noise band around zero (± typical combined 95% SEM).
  if (vel.typicalMargin != null) {
    svg.append(
      s("rect", {
        x: M.l,
        y: y(vel.typicalMargin),
        width: W - M.l - M.r,
        height: Math.max(2, y(-vel.typicalMargin) - y(vel.typicalMargin)),
        fill: "#e8e1d1",
        "fill-opacity": 0.65,
      }),
      s(
        "text",
        { x: W - M.r - 6, y: y(vel.typicalMargin) + 14, class: "pi-axis", "text-anchor": "end" },
        `±${vel.typicalMargin} pts typical margin of error`,
      ),
    );
  }

  // Zero reference line & grid
  for (let tick = -boundY; tick <= boundY; tick += Math.max(20, Math.round(boundY / 2 / 10) * 10)) {
    svg.append(
      s("line", {
        x1: M.l,
        x2: W - M.r,
        y1: y(tick),
        y2: y(tick),
        class: tick === 0 ? "pi-zero-line" : "pi-grid",
      }),
      s(
        "text",
        { x: M.l - 10, y: y(tick) + 4, class: "pi-axis", "text-anchor": "end" },
        `${tick > 0 ? "+" : ""}${tick}`,
      ),
    );
  }

  for (let gx = minX; gx <= maxX; gx += Math.max(20, Math.round((maxX - minX) / 4 / 10) * 10)) {
    svg.append(
      s("line", { x1: x(gx), x2: x(gx), y1: M.t, y2: H - M.b, class: "pi-grid" }),
      s("text", { x: x(gx), y: H - M.b + 18, class: "pi-axis", "text-anchor": "middle" }, String(gx)),
    );
  }

  svg.append(
    s("text", { x: (M.l + W - M.r) / 2, y: H - 6, class: "pi-axis pi-axis-strong", "text-anchor": "middle" }, `Prior ${vel.domain} scale score`),
    s(
      "text",
      {
        x: 16,
        y: (M.t + H - M.b) / 2,
        class: "pi-axis pi-axis-strong",
        "text-anchor": "middle",
        transform: `rotate(-90 16 ${(M.t + H - M.b) / 2})`,
      },
      "Scale change (pts)",
    ),
  );

  // Plot points with clear visual grammar (filled teal = gain beyond error, coral = drop beyond error, hollow navy = within error/untested)
  const color = DOMAIN_FILL[vel.domain] || "#17324d";
  for (const r of vel.rows) {
    const cx = x(r.fromScale);
    const cy = y(r.scaleChange);
    const isGain = r.direction === "gain";
    const isDrop = r.direction === "drop";
    svg.append(
      s(
        "circle",
        {
          cx,
          cy,
          r: isGain || isDrop ? 6.5 : 5,
          fill: isGain ? "#0d7a80" : isDrop ? "#c0452a" : "#fffdf8",
          stroke: isGain ? "#095458" : isDrop ? "#8a2c17" : color,
          "stroke-width": 2.2,
        },
        s(
          "title",
          {},
          `${r.name}: ${r.fromScale} → ${r.toScale} (${r.scaleChange > 0 ? "+" : ""}${r.scaleChange} pts${r.margin != null ? `, margin ±${r.margin}` : ""})`,
        ),
      ),
      isGain || isDrop
        ? s("text", { x: cx, y: cy - 10, class: "pi-axis pi-axis-strong", "text-anchor": "middle" }, r.name.split(" ")[0])
        : null,
    );
  }

  const alt = table(
    `${vel.domain} scale-score change across consecutive same-scale years`,
    ["Student", "Years", "Grades", "Prior scale", "Latest scale", "Change", "Combined margin (95%)", "Beyond error?"],
    vel.rows.map((r) => [
      r.name,
      `${r.fromYear} → ${r.toYear}`,
      r.fromGrade != null && r.toGrade != null ? `${r.fromGrade} → ${r.toGrade}` : "—",
      String(r.fromScale),
      String(r.toScale),
      `${r.scaleChange > 0 ? "+" : ""}${r.scaleChange}`,
      r.margin == null ? "Not supplied" : `±${r.margin}`,
      r.beyondError == null ? "Not tested" : r.beyondError ? "Yes" : "Within margin",
    ]),
  );

  return h(
    "figure",
    { class: "pi-figure" },
    h("figcaption", { class: "pi-figure-q" }, `Where did ${vel.domain} scale scores move beyond measurement error?`),
    svg,
    h(
      "p",
      { class: "pi-figure-reading" },
      `Median ${vel.domain} change: ${vel.medianChange > 0 ? "+" : ""}${Math.round(vel.medianChange)} scale points across ${vel.n} comparable students. ${vel.gains} rose beyond the combined 95% margin of error, ${vel.drops} declined beyond it, and ${vel.within} stayed within normal score variation${vel.untested ? ` (${vel.untested} had no SEM on file)` : ""}.`,
    ),
    h("details", { class: "pi-more" }, h("summary", {}, "Show this as a table"), alt),
  );
}

function velocityView(ws, o) {
  const vel = scaleVelocity(ws.students, o.velDomain);
  return h(
    "div",
    { class: "pi-stack" },
    h(
      "div",
      { class: "pi-seg", role: "group", "aria-label": "Choose domain for scale velocity" },
      DOMAINS.map((d) =>
        h(
          "button",
          {
            type: "button",
            class: `btn small${o.velDomain === d ? " is-on" : ""}`,
            "aria-pressed": String(o.velDomain === d),
            on: {
              click: () => {
                o.velDomain = d;
                ws.rerender();
              },
            },
          },
          domainIcon(d, 15),
          d,
        ),
      ),
    ),
    vel.n
      ? h(
          "div",
          { class: "pi-stack" },
          h(
            "div",
            { class: "pi-kpis" },
            h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Comparable pairs"), h("strong", { class: "pi-kpi-value" }, String(vel.n))),
            h(
              "div",
              { class: "pi-kpi" },
              h("span", { class: "pi-kpi-label" }, "Median scale change"),
              h("strong", { class: "pi-kpi-value" }, `${vel.medianChange > 0 ? "+" : ""}${Math.round(vel.medianChange)} pts`),
            ),
            h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Gains beyond error"), h("strong", { class: "pi-kpi-value" }, String(vel.gains))),
            h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Within margin / untested"), h("strong", { class: "pi-kpi-value" }, String(vel.within + vel.untested))),
          ),
          h("section", { class: "pi-card" }, velocityChart(vel)),
          vel.blockedByReset
            ? h(
                "p",
                { class: "pi-note" },
                `${vel.blockedByReset} student${vel.blockedByReset === 1 ? " was" : "s were"} excluded because adjacent results crossed the ${SCALE_RESET_YEAR} ACCESS scale reset.`,
              )
            : null,
        )
      : h(
          "section",
          { class: "pi-card" },
          h("h3", {}, `No comparable ${o.velDomain} scale-score pairs yet`),
          h(
            "p",
            { class: "pi-note" },
            vel.blockedByReset
              ? `Adjacent results cross the ${SCALE_RESET_YEAR} ACCESS scale reset, so scale change cannot be computed across that boundary.`
              : "Scale-score velocity requires two annual results on the same scale version with reported domain scale scores.",
          ),
        ),
  );
}

/* ── 3. Configurable Target & Exit Distance Planner ────────────────────────────────────── */
function targetView(ws, o) {
  const res = thresholdDistance(ws.students, {
    overallTarget: o.overallTarget,
    domainFloor: o.domainFloor,
  });

  const statusText = {
    "at-or-above": "At or above entered target",
    close: "Within 0.5 of target",
    building: "Building toward target",
    incomplete: "Missing score",
  };
  const statusTone = {
    "at-or-above": "is-ok",
    close: "is-info",
    building: "is-muted",
    incomplete: "is-warn",
  };

  return h(
    "div",
    { class: "pi-stack" },
    h(
      "aside",
      { class: "pi-callout is-limits", role: "note" },
      h("strong", {}, "Planning calculator only. "),
      "Enter your state or district's published Overall target (and optional domain floor) below. This view measures distance to the numbers you entered; it does not supply state policy and never makes an exit or reclassification decision.",
    ),
    h(
      "div",
      { class: "pi-card pi-gl-filters", role: "group", "aria-label": "Configure planning targets" },
      h(
        "label",
        { class: "pi-field", for: "piCohTarget" },
        h("span", {}, "Overall target (1.0–6.0)"),
        h("input", {
          id: "piCohTarget",
          type: "number",
          min: "1.0",
          max: "6.0",
          step: "0.1",
          value: String(o.overallTarget),
          on: {
            change: (e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v) && v >= 1 && v <= 6) {
                o.overallTarget = v;
                ws.rerender();
              }
            },
          },
        }),
      ),
      h(
        "label",
        { class: "pi-field", for: "piCohFloor" },
        h("span", {}, "Optional domain floor"),
        h("input", {
          id: "piCohFloor",
          type: "number",
          min: "1.0",
          max: "6.0",
          step: "0.1",
          placeholder: "None",
          value: o.domainFloor === "" ? "" : String(o.domainFloor),
          on: {
            change: (e) => {
              const raw = e.target.value.trim();
              if (!raw) o.domainFloor = "";
              else {
                const v = Number(raw);
                if (Number.isFinite(v) && v >= 1 && v <= 6) o.domainFloor = v;
              }
              ws.rerender();
            },
          },
        }),
      ),
    ),
    res.valid && res.summary
      ? h(
          "div",
          { class: "pi-stack" },
          h(
            "div",
            { class: "pi-kpis" },
            h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, `At/above ${res.overallTarget.toFixed(1)}`), h("strong", { class: "pi-kpi-value" }, String(res.summary.atOrAbove))),
            h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Within 0.5 level"), h("strong", { class: "pi-kpi-value" }, String(res.summary.close))),
            h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Building toward target"), h("strong", { class: "pi-kpi-value" }, String(res.summary.building))),
            h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Missing needed score"), h("strong", { class: "pi-kpi-value" }, String(res.summary.incomplete))),
          ),
          h(
            "section",
            { class: "pi-card", "aria-labelledby": "piTargetDistT" },
            h("h3", { id: "piTargetDistT" }, "Distance to entered planning target"),
            h(
              "div",
              { class: "pi-table-wrap", role: "region", "aria-labelledby": "piTargetDistT", tabindex: "0" },
              h(
                "table",
                { class: "pi-table" },
                h("caption", { class: "visually-hidden" }, "Student distance to entered planning target"),
                h(
                  "thead",
                  {},
                  h(
                    "tr",
                    {},
                    ["Student", "Result", "Overall", "Distance to target", "Lowest domain", "Planning band"].map((c) =>
                      h("th", { scope: "col" }, c),
                    ),
                  ),
                ),
                h(
                  "tbody",
                  {},
                  res.rows.map((r) =>
                    h(
                      "tr",
                      {},
                      h("th", { scope: "row" }, studentLink(ws, r.student)),
                      h("td", {}, `${r.assessment} ${r.year}${r.grade != null ? ` · Gr ${r.grade}` : ""}`),
                      h("td", { class: "pi-num pi-gl-lv", style: levelStyle(r.overall) }, fmt1(r.overall)),
                      h(
                        "td",
                        { class: "pi-num" },
                        r.overallGap == null
                          ? "—"
                          : r.overallGap <= 0
                            ? `Met (+${Math.abs(r.overallGap).toFixed(1)})`
                            : `−${r.overallGap.toFixed(1)}`,
                      ),
                      h(
                        "td",
                        {},
                        r.lowestDomain
                          ? domainTag(r.lowestDomain.domain, `${r.lowestDomain.domain} ${r.lowestDomain.level.toFixed(1)}`)
                          : "—",
                      ),
                      h("td", {}, h("span", { class: `pi-chip pi-align-pill ${statusTone[r.status]}` }, statusText[r.status])),
                    ),
                  ),
                ),
              ),
            ),
          ),
        )
      : null,
  );
}

/* ── 4. Side-by-Side Student Comparison ────────────────────────────────────────────────── */
function compareChart(items) {
  const W = 640;
  const H = 260;
  const M = { l: 48, r: 20, t: 24, b: 48 };
  const palette = ["#17324d", "#0d7a80", "#c0452a"];
  const groupW = (W - M.l - M.r) / DOMAINS.length;
  const barW = Math.min(32, (groupW - 24) / Math.max(1, items.length));
  const y = (v) => H - M.b - ((Math.max(1, Math.min(6, v)) - 1) / 5) * (H - M.t - M.b);

  const desc = items
    .map(
      (it) =>
        `${it.name}: ${DOMAINS.map((d) => `${d} ${fmt1(it.domains[d].level)}`).join(", ")}`,
    )
    .join("; ");

  const svg = s(
    "svg",
    {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      class: "pi-chart",
      "aria-label": `Side-by-side domain proficiency comparison. ${desc}`,
      preserveAspectRatio: "xMidYMid meet",
    },
    s("title", {}, "Side-by-side student domain comparison"),
    s("desc", {}, desc),
  );

  for (let lv = 1; lv <= 6; lv++) {
    svg.append(
      s("line", { x1: M.l, x2: W - M.r, y1: y(lv), y2: y(lv), class: "pi-grid" }),
      s("text", { x: M.l - 10, y: y(lv) + 4, class: "pi-axis", "text-anchor": "end" }, String(lv)),
    );
  }

  DOMAINS.forEach((d, di) => {
    const gx = M.l + di * groupW + groupW / 2;
    const totalW = items.length * (barW + 4) - 4;
    svg.append(s("text", { x: gx, y: H - 14, class: "pi-axis pi-axis-strong", "text-anchor": "middle" }, d));
    items.forEach((it, si) => {
      const lv = it.domains[d].level;
      if (lv == null) return;
      const bx = gx - totalW / 2 + si * (barW + 4);
      const by = y(lv);
      const bh = Math.max(4, H - M.b - by);
      svg.append(
        s("rect", { x: bx, y: by, width: barW, height: bh, rx: 4, fill: palette[si % palette.length] },
          s("title", {}, `${it.name} · ${d}: ${lv.toFixed(1)}`),
        ),
        s("text", { x: bx + barW / 2, y: by - 5, class: "pi-axis", "text-anchor": "middle" }, lv.toFixed(1)),
      );
    });
  });

  const legend = h(
    "ul",
    { class: "pi-usage-legend", "aria-label": "Compared students" },
    items.map((it, i) =>
      h(
        "li",
        { style: `--dc:${palette[i % palette.length]}` },
        h("span", { class: "pi-legend-dot", "aria-hidden": "true" }),
        it.name,
      ),
    ),
  );

  return h(
    "figure",
    { class: "pi-figure" },
    h("figcaption", { class: "pi-figure-q" }, "How do these students' domain profiles compare?"),
    svg,
    legend,
    h("p", { class: "pi-figure-reading" }, "Compare domain shapes side by side when planning partner work or flexible small groups. Check the Result row in the table below before comparing across grades or years."),
    h(
      "details",
      { class: "pi-more" },
      h("summary", {}, "Show this as a table"),
      table(
        "Side-by-side comparison",
        ["Measure", ...items.map((it) => it.name)],
        [
          ["Latest result", ...items.map((it) => `${it.assessment}${it.grade != null ? ` · Gr ${it.grade}` : ""}`)],
          ["Profile pattern", ...items.map((it) => it.archetype)],
          ...DOMAINS.map((d) => [
            `${d} (level / scale)`,
            ...items.map((it) => {
              const x = it.domains[d];
              return x.level == null
                ? x.status === "not-assessed"
                  ? "Not assessed"
                  : "—"
                : `${x.level.toFixed(1)}${x.scale != null ? ` (${x.scale}${x.sem != null ? ` ±${Math.round(1.96 * x.sem)}` : ""})` : ""}`;
            }),
          ]),
          ...COMPOSITES.map((c) => [
            COMPOSITE_INFO[c].label,
            ...items.map((it) =>
              it.composites[c].level != null
                ? it.composites[c].level.toFixed(1)
                : it.composites[c].scale != null
                  ? `${it.composites[c].scale}*`
                  : "—",
            ),
          ]),
          ["Practice activities", ...items.map((it) => `${it.practiceTotal} (${it.independentShare == null ? "—" : pct(it.independentShare)} own)`)],
        ],
      ),
    ),
  );
}

function compareView(ws, o) {
  const validIds = (o.compareIds || []).filter((id) => ws.students.some((s) => s.id === id));
  if (validIds.length < 2 && ws.students.length >= 2) {
    o.compareIds = ws.students.slice(0, 2).map((s) => s.id);
  }
  const picked = o.compareIds.slice(0, 3);
  const toggle = (id) => {
    const set = new Set(picked);
    if (set.has(id)) {
      if (set.size > 2) set.delete(id);
    } else if (set.size < 3) {
      set.add(id);
    } else {
      const arr = [...set];
      arr.shift();
      arr.push(id);
      o.compareIds = arr;
      return ws.rerender();
    }
    o.compareIds = [...set];
    ws.rerender();
  };

  const items = compareStudents(ws.students, picked);
  return h(
    "div",
    { class: "pi-stack" },
    h(
      "section",
      { class: "pi-card" },
      h("h3", {}, "Choose 2 or 3 students to compare side by side"),
      h(
        "div",
        { class: "pi-compare-picks", role: "group", "aria-label": "Select students to compare" },
        ws.students.map((st) => {
          const on = picked.includes(st.id);
          return h(
            "button",
            {
              type: "button",
              class: `pi-chipbtn${on ? " is-on" : ""}`,
              "aria-pressed": String(on),
              on: { click: () => toggle(st.id) },
            },
            st.name,
          );
        }),
      ),
    ),
    items.length >= 2
      ? h("section", { class: "pi-card" }, compareChart(items))
      : h("p", { class: "pi-note" }, "Select at least two students to compare."),
  );
}

export function renderCohorts(ws) {
  if (!ws.students.length) return emptyState(ws);
  const o = opts(ws);
  const current = ws.sub.cohortLens || "archetypes";
  return h(
    "div",
    { class: "pi-stack pi-cohorts-view", "data-view": "cohorts" },
    sectionHead(
      "Cohort & domain lab",
      "Explore strengths-based domain archetypes, SEM-aware scale-score velocity, configurable planning target distances, and side-by-side student profiles.",
    ),
    subnav(
      ws,
      "cohortLens",
      [
        ["archetypes", "Profile archetypes"],
        ["velocity", "Scale velocity & SEM"],
        ["targets", "Target distance"],
        ["compare", "Compare students"],
      ],
      current,
    ),
    current === "velocity"
      ? velocityView(ws, o)
      : current === "targets"
        ? targetView(ws, o)
        : current === "compare"
          ? compareView(ws, o)
          : archetypesView(ws, o),
  );
}
