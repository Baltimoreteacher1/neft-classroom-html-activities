// Class data > Planning Studio and the command-center cards. Every string is a text node (dom.js h()); a control
// change re-draws only this view, keeps keyboard focus on the control, and saves through ws.cdSave().
import { pct } from "./cd-core.js";
import {
  AUDIENCES,
  CYCLES,
  PURPOSES,
  commandCards,
  listNames,
  normalizePlanning,
  planContext,
  priorityAction,
  priorityReason,
} from "./cd-plan.js";
import { buildPlanningReportHTML } from "./cd-plan-files.js";
import {
  buildPlanningPrompt,
  buildPlanningStudioText,
  buildStudentFamilySummary,
  familyLang,
  familySummariesText,
  buildAdminBriefText,
} from "./cd-plan-text.js";
import { clear, h, table } from "./dom.js";
import { actionBar, noClassData, patchClassData, privacyNote } from "./view-cd-io.js";
import { kpi, sectionHead } from "./view-common.js";

export function renderClassCommandCenter(ws) {
  const ctx = planContext(ws.cd, ws.cdData(), ws.students || []);
  return h(
    "section",
    { class: "cd-command-grid no-print", "aria-label": "Class snapshot" },
    commandCards(ctx).map((c) =>
      h(
        "div",
        { class: `cd-command-card is-${c.tone}` },
        h("p", { class: "cd-command-label" }, c.label),
        h("p", { class: "cd-command-title" }, c.title),
        h("p", { class: "cd-command-text" }, c.text),
      ),
    ),
  );
}

const field = (id, label, control) =>
  h("div", { class: "pi-field" }, h("label", { for: id }, label), control);
const select = (id, options, current, onChange) =>
  h(
    "select",
    { id, on: { change: (e) => onChange(e.target.value) } },
    options.map(([v, l]) => h("option", { value: v, selected: v === current }, l)),
  );
const check = (id, label, on, onChange) =>
  h(
    "label",
    { class: "pi-check", for: id },
    h("input", {
      id,
      type: "checkbox",
      checked: on,
      on: { change: (e) => onChange(e.target.checked) },
    }),
    label,
  );
const card = (title, lead, ...kids) =>
  h(
    "section",
    { class: "pi-card cd-card" },
    h("h3", {}, title),
    lead ? h("p", { class: "cd-lead" }, lead) : null,
    ...kids,
  );

function controls(planning, set) {
  return h(
    "div",
    { class: "cd-controls no-print", role: "group", "aria-label": "Planning choices" },
    field(
      "cd-plan-purpose",
      "Grouping purpose",
      select(
        "cd-plan-purpose",
        PURPOSES.map((p) => [p[0], p[1]]),
        planning.purpose,
        (v) => set("purpose", v, "cd-plan-purpose"),
      ),
    ),
    field(
      "cd-plan-minutes",
      "Minutes available (15 to 120)",
      h("input", {
        id: "cd-plan-minutes",
        type: "number",
        min: "15",
        max: "120",
        step: "1",
        inputmode: "numeric",
        value: planning.minutes,
        on: { change: (e) => set("minutes", e.target.value, "cd-plan-minutes") },
      }),
    ),
    field(
      "cd-plan-cycle",
      "Planning cycle",
      select(
        "cd-plan-cycle",
        CYCLES.map((c) => [c, c]),
        planning.cycle,
        (v) => set("cycle", v, "cd-plan-cycle"),
      ),
    ),
    field(
      "cd-plan-audience",
      "Summary audience",
      select("cd-plan-audience", AUDIENCES, planning.audience, (v) =>
        set("audience", v, "cd-plan-audience"),
      ),
    ),
    check("cd-plan-esol", "Add language supports from ACCESS levels", planning.includeESOL, (v) =>
      set("includeESOL", v, "cd-plan-esol"),
    ),
    check("cd-plan-family", "Show student and family summaries", planning.includeFamily, (v) =>
      set("includeFamily", v, "cd-plan-family"),
    ),
  );
}

function languageBlock(ctx) {
  const placed = ctx.languageClass.reduce((n, l) => n + l.count, 0);
  const without = ctx.summaries.length - placed;
  return card(
    "Language supports to pre-plan",
    "Built from the ACCESS overall levels on file. Each line is what to prepare for the task, so every student can take part in the same math.",
    ctx.languageClass.length
      ? h(
          "ul",
          { class: "cd-lang-list" },
          ctx.languageClass.map((l) =>
            h("li", {}, h("strong", {}, `${l.label}: ${l.count} student(s). `), l.line),
          ),
        )
      : h(
          "p",
          {},
          "No ACCESS overall levels were found for these students. Add students in the Teacher Hub, or import levels, and supports for each group will appear here.",
        ),
    placed && without
      ? h(
          "p",
          { class: "cd-hint" },
          `${without} student(s) have no ACCESS overall level on file, so no language line is added for them.`,
        )
      : null,
  );
}

function agendaCard(ctx) {
  return card(
    "Next-Day Teaching Map",
    `A timed agenda for ${ctx.planning.minutes} minutes and the selected grouping purpose.`,
    h(
      "ol",
      { class: "cd-agenda" },
      ctx.agenda.map(([time, title, text]) =>
        h(
          "li",
          { class: "cd-agenda-step" },
          h("span", { class: "cd-agenda-time" }, time),
          h("div", {}, h("strong", {}, title), h("p", {}, text)),
        ),
      ),
    ),
  );
}

function briefCard(ctx) {
  const top = ctx.priorities[0];
  const brief = (title, text) =>
    h("div", { class: "cd-brief" }, h("h4", {}, title), h("p", {}, text));
  return card(
    "Admin / Coach Brief",
    "A meeting-ready summary of what the data says and what you will do next.",
    h(
      "div",
      { class: "cd-brief-grid" },
      brief(
        "Need",
        top
          ? `${top.standard}: ${pct(top.belowPct)} below target.`
          : "Add standard data for a clearer need.",
      ),
      brief(
        "Response",
        `${ctx.purposeLabel} with ${ctx.groups.length} group(s), starting with the highest-need group.`,
      ),
      brief("Evidence", "3-question exit ticket, then re-upload results to check movement."),
    ),
    h(
      "p",
      { class: "cd-translation" },
      h("strong", {}, "Meeting language: "),
      buildAdminBriefText(ctx).split("\n").slice(1, 8).join(" "),
    ),
  );
}

function groupCard(g) {
  const row = (label, body) => [h("dt", {}, label), h("dd", {}, body)];
  return h(
    "article",
    { class: "cd-lesson" },
    h("h4", {}, g.name),
    h("p", { class: `cd-tag is-${g.kind}` }, `${g.students.length} student(s) · ${pct(g.avg)}`),
    h(
      "dl",
      { class: "cd-rows" },
      row("Students", listNames(g.students, 18)),
      row("Focus", g.focus),
      row("Teacher move", g.teacherMove),
      row("Student task", g.task),
      row("Quick check", g.check),
      row("Access support", g.support),
      g.language.length
        ? row(
            "Language support for this task",
            h(
              "ul",
              { class: "cd-lang-list" },
              g.language.map((l) =>
                h(
                  "li",
                  {},
                  h("strong", {}, `${l.label}, ${l.count} student(s) in this group: `),
                  l.line,
                ),
              ),
            ),
          )
        : null,
    ),
  );
}

function promptCard(ws, ctx, state, redraw) {
  const area = h(
    "textarea",
    { id: "cd-plan-prompt", class: "cd-prompt", readonly: true, rows: 12 },
    buildPlanningPrompt(ctx, { names: state.names }),
  );
  return h(
    "section",
    { class: "pi-card cd-card cd-prompt-card" },
    h("h3", {}, "AI Prompt Export"),
    h(
      "p",
      { class: "cd-lead" },
      "Copy this into a lesson-planning tool. Student names are left out unless you add them.",
    ),
    h("label", { for: "cd-plan-prompt", class: "cd-label" }, "Prompt text"),
    area,
    check(
      "cd-plan-names",
      "Include student names in the prompt",
      state.names,
      (v) => ((state.names = v), redraw("cd-plan-names")),
    ),
    state.names
      ? h(
          "p",
          { class: "cd-notice" },
          "The prompt now contains student names. Only paste it into a tool your school has approved for student information.",
        )
      : null,
    actionBar(ws, [
      {
        label: "Copy AI prompt",
        primary: true,
        copy: () => area.value,
        field: area,
        done: "AI prompt copied.",
      },
      {
        label: "Download prompt",
        download: () => ({
          name: "class-data-ai-prompt.txt",
          text: area.value,
          type: "text/plain",
        }),
      },
    ]),
  );
}

function familyCard(ws, ctx) {
  const lang = familyLang(ctx.planning);
  const focus = ctx.priorities[0]?.standard;
  const shown = ctx.summaries.slice(0, 10);
  return h(
    "section",
    { class: "pi-card cd-card" },
    h("h3", {}, "Student / Family Conference Summaries"),
    h(
      "p",
      { class: "cd-lead" },
      "Plain-language summaries for quick conferences, goal-setting, or notes to families. The band names the work, not the child.",
    ),
    h(
      "div",
      { class: "cd-family-grid" },
      shown.map((s) =>
        h(
          "article",
          { class: "cd-family-card" },
          h("h4", {}, s.student),
          h("p", {}, buildStudentFamilySummary(s, focus, ctx.target, lang)),
        ),
      ),
    ),
    ctx.summaries.length > shown.length
      ? h(
          "p",
          { class: "cd-hint" },
          `Showing ${shown.length} of ${ctx.summaries.length} students. Copy summaries includes everyone.`,
        )
      : null,
    actionBar(ws, [
      {
        label: "Copy summaries",
        copy: () => familySummariesText(ctx),
        done: "Student and family summaries copied.",
      },
    ]),
  );
}

function build(ws, ctx, state, set, redraw) {
  const { stats, pred } = ctx;
  const top = ctx.priorities[0]?.standard || "priority skill";
  const tiles = h(
    "div",
    { class: "pi-kpis cd-tiles" },
    kpi("Focus", top),
    kpi("Average", pct(stats.avg), "current average"),
    kpi("Target", pct(stats.atTarget), `at or above ${ctx.target}%`),
    kpi("Groups", String(ctx.groups.length), "flexible planning group(s)"),
    kpi("Prediction", pred.reg ? `${pct(pred.projected)} projected` : "Needs more trend data"),
  );
  return [
    sectionHead(
      "Planning Studio",
      "Turn the data into classroom moves: groups, mini-lessons, meeting notes, summaries for students and families, and an AI lesson prompt.",
    ),
    actionBar(ws, [
      {
        label: "Copy planning summary",
        primary: true,
        copy: () => buildPlanningStudioText(ctx),
        done: "Planning summary copied.",
      },
      {
        label: "Export planning report",
        download: () => ({
          name: "class-data-planning-report.html",
          text: buildPlanningReportHTML(ctx),
          type: "text/html",
        }),
      },
      { label: "Print or save as PDF", run: () => window.print() },
    ]),
    privacyNote(),
    controls(ctx.planning, set),
    tiles,
    h(
      "p",
      { class: "cd-note" },
      h("strong", {}, "Your choice: "),
      `${ctx.purposeLabel} changes how groups are built, so you can aim at reteaching, collaboration, intervention, peer support, extension or test prep.`,
    ),
    ctx.languageOn ? languageBlock(ctx) : null,
    h("div", { class: "cd-two" }, agendaCard(ctx), briefCard(ctx)),
    h(
      "section",
      { class: "pi-card cd-card" },
      h("h3", {}, "Small-Group Mini-Lessons"),
      h(
        "p",
        { class: "cd-lead" },
        "Each group gets a focus, teacher move, student task, quick check and access support.",
      ),
      h("div", { class: "cd-lesson-grid" }, ctx.groups.map(groupCard)),
    ),
    h(
      "div",
      { class: "cd-two" },
      card(
        "Standards Priority Planner",
        "Use this order to decide what to reteach first, second and third.",
        table(
          "Standards priority",
          ["Priority", "Standard / Skill", "Why it matters", "Recommended action"],
          ctx.priorities.map((p, i) => [
            i + 1,
            p.standard,
            priorityReason(p, i),
            priorityAction(i),
          ]),
        ),
      ),
      promptCard(ws, ctx, state, redraw),
    ),
    ctx.planning.includeFamily ? familyCard(ws, ctx) : null,
  ];
}

export function renderClassPlanning(ws) {
  if (!ws.cdData().length) return noClassData();
  const host = h("div", { class: "cd-view cd-planning" });
  const state = { names: false };
  const draw = (focusId) => {
    clear(host).append(
      ...build(ws, planContext(ws.cd, ws.cdData(), ws.students || []), state, set, draw),
    );
    if (focusId) document.getElementById(focusId)?.focus();
  };
  const set = (key, value, focusId) => {
    patchClassData(ws, { planning: normalizePlanning({ ...ws.cd.planning, [key]: value }) }, { render: false });
    draw(focusId);
    ws.announce?.(
      `Planning updated. ${planContext(ws.cd, ws.cdData(), ws.students || []).groups.length} group(s).`,
    );
  };
  draw();
  return host;
}
