// Cycle Plans view. Three choices make a first draft: a plan type, a student or group, and Build draft. Every
// field of the draft is editable before it is saved to ws.state.plans2[id] (the older ws.state.plans is never
// touched). Saved plans can be marked reviewed, opened again, linked to resources and copied as text.
import { DEFAULT_KLU, DOMAIN_LIST, KLUS, WIDA_LINKS } from "./instruction-data.js";
import { reexplain, tagsFromState } from "./grouping.js";
import { buildPlan, PLAN_TYPE_IDS, PLAN_TYPES, planText, validatePlan } from "./plan-builder.js";
import { recordsOf } from "./records.js";
import { h } from "./dom.js";
import { btn, labelled, opt } from "./view-groups.js";
import { emptyState, explain, sectionHead } from "./view-common.js";

const ui = (ws) => {
  ws.sub ||= {};
  return (ws.sub.plans ||= {
    type: "group-plan",
    who: "",
    domain: "",
    klu: "",
    cycle: "",
    draft: null,
    openId: null,
    copy: "",
  });
};
const store = (ws) => (ws.state.plans2 ||= {});
const today = (ws) => (ws.today instanceof Date ? ws.today : new Date());
const clone = (x) => JSON.parse(JSON.stringify(x));
const lines = (t) =>
  String(t || "")
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Groups from saved group plans, with names rebuilt so they match the Flexible groups board. */
function savedGroups(ws) {
  const ctx = {
    students: ws.students,
    evidence: ws.state.evidence || {},
    tags: tagsFromState(
      ws.state,
      ws.students.map((s) => s.id),
    ),
  };
  return Object.values(ws.state.groupPlans || {}).flatMap((p) => {
    const full = reexplain(p, ctx);
    return full.groups.map((g) => ({
      key: `g:${p.id}:${g.id}`,
      planId: p.id,
      group: g,
      goal: p.goal,
    }));
  });
}

/** The domain the student's most recent report lists lowest, as a starting choice only. */
function suggestedDomain(student) {
  const rec = recordsOf(student).at(-1);
  const rows = rec
    ? DOMAIN_LIST.filter((d) => rec.domains[d].level != null).sort(
        (a, b) => rec.domains[a].level - rec.domains[b].level,
      )
    : [];
  return rows[0] || "Writing";
}

function resolveWho(ws, who) {
  if (who.startsWith("g:")) {
    const hit = savedGroups(ws).find((g) => g.key === who);
    if (!hit) return null;
    const ids = hit.group.members.map((m) => m.id);
    return {
      students: ws.students.filter((s) => ids.includes(s.id)),
      group: { id: hit.group.id, name: hit.group.name },
      goal: hit.goal,
      focus: hit.group.focus,
    };
  }
  const s = ws.students.find((x) => x.id === who.slice(2));
  return s ? { students: [s], group: null, goal: null, focus: null } : null;
}

function build(ws) {
  const u = ui(ws);
  const who = resolveWho(ws, u.who);
  if (!who) return;
  const domain = u.domain || who.goal?.domain || suggestedDomain(who.students[0]);
  const klu = u.klu || who.goal?.klu || null;
  u.draft = buildPlan({
    type: u.type,
    students: who.students,
    group: who.group,
    focus: {
      domain,
      klu,
      topic: who.goal?.objective || "",
      focusKey: who.focus?.confirmed ? who.focus.key : null,
      cycleId: u.cycle || null,
    },
    cycleLength: null,
    evidence: ws.state.evidence || {},
    tags: tagsFromState(
      ws.state,
      who.students.map((s) => s.id),
    ),
    today: new Date(today(ws)),
  });
  ws.announce?.("Draft built. Every field can be edited before you save.");
  ws.rerender?.();
}

function chooser(ws) {
  const u = ui(ws);
  const groups = savedGroups(ws);
  const single = PLAN_TYPES[u.type]?.group === false;
  if (!u.who || !resolveWho(ws, u.who))
    u.who =
      single || !groups.length
        ? `s:${ws.selected && ws.students.some((s) => s.id === ws.selected) ? ws.selected : ws.students[0].id}`
        : groups[0].key;
  const type = h(
    "select",
    {
      id: "pl-type",
      on: {
        change: (e) => {
          u.type = e.target.value;
          u.who = "";
          ws.rerender?.();
        },
      },
    },
    PLAN_TYPE_IDS.map((t) => opt(t, PLAN_TYPES[t].label, t === u.type)),
  );
  const who = h(
    "select",
    {
      id: "pl-who",
      on: {
        change: (e) => {
          u.who = e.target.value;
          u.domain = "";
          u.klu = "";
          ws.rerender?.();
        },
      },
    },
    !single && groups.length
      ? h(
          "optgroup",
          { label: "Groups from Flexible groups" },
          groups.map((g) =>
            opt(g.key, `${g.group.name} (${g.group.members.length})`, g.key === u.who),
          ),
        )
      : null,
    h(
      "optgroup",
      { label: "Students" },
      ws.students.map((s) => opt(`s:${s.id}`, s.name, `s:${s.id}` === u.who)),
    ),
  );
  const target = resolveWho(ws, u.who);
  const dDefault =
    u.domain || target?.goal?.domain || (target ? suggestedDomain(target.students[0]) : "Writing");
  const domain = h(
    "select",
    {
      id: "pl-pdomain",
      on: {
        change: (e) => {
          u.domain = e.target.value;
        },
      },
    },
    DOMAIN_LIST.map((d) => opt(d, d, d === dDefault)),
  );
  const klu = h(
    "select",
    {
      id: "pl-pklu",
      on: {
        change: (e) => {
          u.klu = e.target.value;
        },
      },
    },
    [
      opt("", `Not chosen (${DEFAULT_KLU} is used)`, !u.klu && !target?.goal?.klu),
      ...KLUS.map((k) => opt(k, k, k === (u.klu || target?.goal?.klu))),
    ],
  );
  const cycles = Array.isArray(ws.state.cycles)
    ? ws.state.cycles
    : Object.values(ws.state.cycles || {});
  const cycle = cycles.length
    ? h(
        "select",
        {
          id: "pl-cycle",
          on: {
            change: (e) => {
              u.cycle = e.target.value;
            },
          },
        },
        [
          opt("", "No cycle linked", !u.cycle),
          ...cycles
            .filter((c) => c?.id)
            .map((c) => opt(c.id, c.name || c.title || c.id, c.id === u.cycle)),
        ],
      )
    : null;
  return h(
    "form",
    {
      class: "pl-form",
      "aria-label": "Plan choices",
      on: {
        submit: (e) => {
          e.preventDefault();
          build(ws);
        },
      },
    },
    h(
      "div",
      { class: "pl-row" },
      labelled("Plan type", type),
      labelled("Student or group", who, "Groups appear after you propose them in Flexible groups."),
    ),
    h(
      "details",
      { class: "pi-more" },
      h("summary", {}, "Domain, Key Language Use and cycle (optional)"),
      h(
        "div",
        { class: "pl-row" },
        labelled(
          "Domain",
          domain,
          target?.goal
            ? "Taken from the group's goal."
            : "A starting point from the latest report. Change it to match your teaching.",
        ),
        labelled("Key Language Use", klu),
        cycle ? labelled("Linked cycle", cycle) : null,
      ),
    ),
    h(
      "div",
      { class: "pi-row" },
      h("button", { type: "submit", class: "btn", "data-build": "" }, "Build draft"),
    ),
  );
}

/** One editable control that writes its value back into a plan clone on Save. */
function editor(binds) {
  const text = (label, value, set, { rows = 3, split = false } = {}) => {
    const el = h("textarea", { rows: String(rows), maxlength: "2000" });
    el.value = split ? (value || []).join("\n") : value || "";
    binds.push((p) => set(p, split ? lines(el.value) : el.value.trim()));
    return labelled(label, el);
  };
  const line = (label, value, set, attrs = {}) => {
    const el = h("input", { type: "text", maxlength: "200", ...attrs });
    el.value = value ?? "";
    binds.push((p) => set(p, el.value.trim()));
    return labelled(label, el);
  };
  return { text, line };
}

function form(ws, draft, saved) {
  const binds = [];
  const { text, line } = editor(binds);
  const date = h("input", { type: "date", value: draft.followUpAssessmentDate });
  binds.push((p) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date.value)) p.followUpAssessmentDate = date.value;
  });
  const b = draft.basis;
  const save = () => {
    const out = clone(draft);
    for (const f of binds) f(out);
    out.status = out.reviewed ? "reviewed" : "draft";
    const missing = validatePlan(out);
    if (missing.length) {
      ws.announce?.(`Not saved. Missing: ${missing.join(", ")}.`);
      return;
    }
    store(ws)[out.id] = out;
    ui(ws).draft = null;
    ui(ws).openId = out.id;
    ws.save?.();
    ws.announce?.("Plan saved.");
    ws.rerender?.();
  };
  return h(
    "form",
    {
      class: "pl-plan",
      "data-plan-form": draft.id,
      "aria-label": `Edit ${draft.title}`,
      on: {
        submit: (e) => {
          e.preventDefault();
          save();
        },
      },
    },
    line("Title", draft.title, (p, v) => {
      p.title = v;
    }),
    explain({
      summary: b.needsConfirmation
        ? "This draft is a starting point to confirm with classroom work."
        : "This draft follows from classroom evidence you have already collected.",
      evidence: h("p", {}, b.explanation.observed),
      uncertain: b.explanation.missing,
      act: b.confirmWith,
    }),
    draft.basis.mixedComparability
      ? h(
          "p",
          { class: "pl-mixed", role: "note" },
          "These students' levels come from different grade clusters or score versions and were not compared.",
        )
      : null,
    text("Content objective", draft.contentObjective, (p, v) => {
      p.contentObjective = v;
    }),
    text("Language objective", draft.languageObjective, (p, v) => {
      p.languageObjective = v;
    }),
    h(
      "div",
      { class: "pl-wida" },
      h("h4", {}, "WIDA alignment"),
      h(
        "p",
        {},
        `Grade cluster ${draft.wida.gradeCluster || "not set (add the tested grade)"}, ${draft.wida.domain}, Key Language Use: ${draft.wida.klu}.`,
      ),
      h("p", { class: "fine" }, WIDA_LINKS.note),
      h(
        "p",
        {},
        h("a", { href: draft.wida.standardsUrl, rel: "noopener" }, "WIDA ELD Standards Framework"),
        " · ",
        h(
          "a",
          { href: draft.wida.chartsUrl, rel: "noopener" },
          `WIDA Language Charts (${draft.wida.release})`,
        ),
      ),
    ),
    text(
      "Success criteria (one per line)",
      draft.successCriteria,
      (p, v) => {
        p.successCriteria = v;
      },
      { rows: 4, split: true },
    ),
    h(
      "fieldset",
      { class: "pi-fieldset" },
      h(
        "legend",
        {},
        `Activity sequence: ${PLAN_TYPES[draft.type].shape === "days" ? "day by day" : "week by week"}`,
      ),
      draft.sequence.map((slot, i) =>
        h(
          "div",
          { class: "pl-slot" },
          h("h4", {}, slot.label),
          slot.items.map((it, j) =>
            text(
              `${slot.label}: ${it.cyclePhase}`,
              it.what,
              (p, v) => {
                p.sequence[i].items[j].what = v;
              },
              { rows: 3 },
            ),
          ),
        ),
      ),
    ),
    h(
      "fieldset",
      { class: "pi-fieldset" },
      h("legend", {}, `Supports and fade schedule: ${draft.supports.tier}`),
      text(
        "Supports to start with (one per line)",
        draft.supports.start,
        (p, v) => {
          p.supports.start = v;
        },
        { rows: 3, split: true },
      ),
      text(
        "Fade schedule (one step per line)",
        draft.supports.fadeSchedule,
        (p, v) => {
          p.supports.fadeSchedule = v;
        },
        { rows: 4, split: true },
      ),
      h("p", { class: "fine" }, draft.supports.keepsGradeLevelDemand),
    ),
    text("Formative assessment", draft.formativeAssessment, (p, v) => {
      p.formativeAssessment = v;
    }),
    h(
      "fieldset",
      { class: "pi-fieldset" },
      h(
        "legend",
        {},
        "Feedback and revision: Evidence, response, attempt, feedback, revision, new independent attempt, updated planning",
      ),
      draft.feedbackRevision.map((f, i) =>
        h(
          "div",
          { class: "pl-slot" },
          text(
            `${f.cyclePhase}: what you do`,
            f.teacher,
            (p, v) => {
              p.feedbackRevision[i].teacher = v;
            },
            { rows: 2 },
          ),
          text(
            `${f.cyclePhase}: what the student does`,
            f.student,
            (p, v) => {
              p.feedbackRevision[i].student = v;
            },
            { rows: 2 },
          ),
        ),
      ),
    ),
    labelled("Follow-up assessment date", date),
    draft.twrRoutines.length
      ? h(
          "div",
          { class: "pl-twr" },
          h("h4", {}, "Routines for this plan"),
          h(
            "ul",
            {},
            draft.twrRoutines.map((r) =>
              h("li", {}, h("strong", {}, `${r.label}: `), r.steps.join(" ")),
            ),
          ),
        )
      : null,
    h(
      "div",
      { class: "pl-delivery" },
      h("h4", {}, "How it is delivered"),
      h(
        "p",
        {},
        `${draft.delivery.setting}. About ${draft.delivery.sessionsPerWeek} sessions a week, ${draft.delivery.minutes} minutes each.`,
      ),
      draft.delivery.notes.length
        ? h(
            "ul",
            {},
            draft.delivery.notes.map((n) => h("li", {}, n)),
          )
        : null,
    ),
    h(
      "details",
      { class: "pi-more" },
      h("summary", {}, "Source evidence (reported scores and classroom work, kept separate)"),
      h("h4", {}, "Reported scores"),
      h(
        "ul",
        {},
        draft.sourceEvidence.reported.map((r) => h("li", {}, `${r.studentName}: ${r.text}`)),
      ),
      h("h4", {}, "Classroom evidence"),
      draft.sourceEvidence.classroom.length
        ? h(
            "ul",
            {},
            draft.sourceEvidence.classroom.map((r) => h("li", {}, `${r.studentName}: ${r.text}`)),
          )
        : h("p", { class: "fine" }, "None yet. Add rubric-scored items in the evidence view."),
    ),
    draft.resources.length
      ? h(
          "div",
          { class: "pl-resources" },
          h("h4", {}, "Resources"),
          h(
            "ul",
            {},
            draft.resources.map((r) =>
              h(
                "li",
                {},
                h("a", { href: r.href, "data-activity": r.id }, r.title),
                r.why ? ` ${r.why}` : "",
              ),
            ),
          ),
        )
      : null,
    text(
      "Documented accommodations (teacher-entered)",
      draft.documentedAccommodations,
      (p, v) => {
        p.documentedAccommodations = v;
      },
      { rows: 2 },
    ),
    h("p", { class: "fine" }, draft.accommodationsNote),
    text(
      "Notes",
      draft.teacherNotes,
      (p, v) => {
        p.teacherNotes = v;
      },
      { rows: 3 },
    ),
    h(
      "div",
      { class: "pi-row" },
      h(
        "button",
        { type: "submit", class: "btn", "data-save-plan": "" },
        saved ? "Save changes" : "Save plan",
      ),
      btn(
        "Discard draft",
        () => {
          ui(ws).draft = null;
          ws.rerender?.();
        },
        "btn ghost",
      ),
    ),
  );
}

function savedList(ws) {
  const plans = Object.values(store(ws)).sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt)),
  );
  if (!plans.length) return h("p", { class: "fine" }, "No saved plans yet.");
  return h(
    "ul",
    { class: "pl-saved" },
    plans.map((p) =>
      h(
        "li",
        { class: "pl-saved-item", "data-saved-plan": p.id },
        h("strong", {}, p.title),
        h(
          "span",
          { class: "pl-chips" },
          h(
            "span",
            { class: "pi-chip" },
            p.reviewed
              ? `Reviewed ${String(p.reviewedAt).slice(0, 10)}`
              : "Draft: not yet reviewed",
          ),
          h("span", { class: "pi-chip" }, `Follow-up ${p.followUpAssessmentDate}`),
          h("span", { class: "pi-chip" }, `Review by ${p.reviewBy}`),
        ),
        p.resources?.length
          ? h(
              "p",
              { class: "fine" },
              "Resources: ",
              p.resources.map((r, i) => [
                i ? ", " : "",
                h("a", { href: r.href, "data-activity": r.id }, r.title),
              ]),
            )
          : null,
        h(
          "div",
          { class: "pi-row" },
          btn(
            "Open to edit",
            () => {
              ui(ws).draft = clone(p);
              ui(ws).openId = p.id;
              ws.rerender?.();
            },
            "btn small",
            { "aria-label": `Open ${p.title} to edit` },
          ),
          p.reviewed
            ? null
            : btn(
                "Mark reviewed",
                () => {
                  store(ws)[p.id] = {
                    ...p,
                    reviewed: true,
                    reviewedAt: new Date(today(ws)).toISOString(),
                    status: "reviewed",
                  };
                  ws.save?.();
                  ws.announce?.("Plan marked reviewed.");
                  ws.rerender?.();
                },
                "btn small ghost",
                { "data-review": p.id, "aria-label": `Mark ${p.title} reviewed` },
              ),
          btn(
            "Copy as text",
            () => {
              ui(ws).copy = planText(p);
              try {
                globalThis.navigator?.clipboard?.writeText(ui(ws).copy).catch(() => {});
              } catch {
                /* text box below is the fallback */
              }
              ws.rerender?.();
            },
            "btn small ghost",
            { "aria-label": `Copy ${p.title} as text` },
          ),
        ),
      ),
    ),
  );
}

export function renderPlans(ws) {
  if (!ws.students.length) return emptyState(ws);
  const u = ui(ws);
  const draft = u.draft;
  return h(
    "div",
    { class: "pi-stack pl-view", "data-view": "plans" },
    sectionHead(
      "Cycle plans",
      "Evidence, instructional response, student attempt, feedback, revision, a new independent attempt, then updated planning. Every plan is a draft you edit.",
    ),
    chooser(ws),
    draft ? form(ws, draft, Boolean(store(ws)[draft.id])) : null,
    h("h3", { class: "pi-h" }, "Saved plans"),
    savedList(ws),
    u.copy
      ? labelled(
          "Plan text (copy it)",
          h("textarea", { id: "pl-plan-copy", rows: "10", readonly: true, value: u.copy }),
        )
      : null,
  );
}

export const PLAN_VIEWS = Object.freeze([
  { id: "plans", label: "Cycle plans", render: renderPlans },
]);
