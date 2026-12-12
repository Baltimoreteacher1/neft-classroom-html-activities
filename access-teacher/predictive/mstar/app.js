// MSTAR Predictions & Planning Lab — workspace controller.
//
// One page, six operational panels plus a methodology panel, driven by the pure modules beside it. The controller
// assembles evidence from the Teacher Hub's own WIDA stores, renders the MSTAR blueprint, readiness and planning
// studios, and persists only what the teacher edits (academic evidence, plans, observations) locally in this browser.
//
// The lab never computes or displays an unvalidated probability. Levels B and C remain closed behind activationGate()
// until real post-spring-2027 MSTAR outcome data exist and pass every psychometric acceptance check.
import { clear, h } from "../dom.js";
import { loadRealStudents, read, write } from "../store.js";
import {
  assessmentLine,
  BLUEPRINT_SPEC_OPTIONS,
  claimsBalance,
  formFor,
  MSTAR_FORM_FACTS,
  mstarShiftFor,
  rubricFor,
  timelineFor,
  toolsPolicyFor,
  widaCluster,
} from "./blueprints.js";
import { DEMANDS, demandById, demandsFor } from "./demands.js";
import { DEMO_BANNER, demoAcademic, demoStudents } from "./demo.js";
import {
  ACADEMIC_KINDS,
  classDistribution,
  loadAcademic,
  loadObservations,
  loadPlans,
  saveAcademic,
  saveObservations,
  savePlans,
  studentBundle,
} from "./evidence.js";
import {
  CLASS_SUMMARY_HEADERS,
  classSummaryRows,
  familySummary,
  gapReportHTML,
  methodologyHTML,
  OFFICIAL_NOTE,
  planHTML,
  planJSON,
  toCSV,
} from "./exports.js";
import { recommendGroups } from "./grouping.js";
import { buildPreview, commitImport, TEMPLATE_CSV, TEMPLATE_HEADERS, undoImport } from "./import.js";
import { ACCEPTANCE, activationGate, forecastAvailability, LADDER, MODEL_REGISTRY } from "./models.js";
import { buildClassPlan, buildGroupPlan, buildPlan, crossContentBrief, CYCLE_WEEKS, standardsFor } from "./plan.js";
import { addObservation, fadeAdvice, OBSERVATION_KINDS, progressSummary, SCORES, validateObservation } from "./progress.js";
import { applicableAssessments, HS_COURSE_OPTIONS, isHighSchool, scoringGaps, SUBJECTS, transitionNote } from "./registry.js";
import { resourcesFor } from "./resources.js";
import { attemptSummary, DISCLAIMER, runScenario, scenarioLeverage, trajectory } from "./scenario.js";
import { registryProblems, SOURCE_REGISTRY } from "./sources.js";
import {
  button,
  card,
  dataTable,
  definitionList,
  details,
  domainProfileBars,
  download,
  field,
  note,
  pill,
  printHTML,
  section,
  select,
} from "./ui.js";
import {
  adaptiveArchitecture,
  bandLegend,
  capabilityLadderVisual,
  claimBar,
  claimStrip,
  classBandChart,
  classBottleneckChart,
  clusterBars,
  codeList,
  codePill,
  demandMatrix,
  evidenceRing,
  formatChips,
  levelRibbon,
  loadPips,
  mathStandardsGrid,
  pairedDiagnosticCard,
  phaseTimeline,
  rangeBars,
  rubricCard,
  scenarioComparison,
  shiftStrip,
  statRow,
  statTile,
  toolsCard,
  weeklyRoadmap,
} from "./visuals.js";

const YEARS = ["2026-27", "2027-28", "2025-26"];
const SUBJECT_IDS = ["math", "ela", "science", "social"];
const MODE_KEY = "accessTeacher:v1:mstar:mode";
const TABS = [
  { id: "workspace", label: "Workspace" },
  { id: "subject", label: "Blueprint & Demands" },
  { id: "plan", label: "Plan" },
  { id: "groups", label: "Groups" },
  { id: "progress", label: "Progress & Scenarios" },
  { id: "evidence", label: "Evidence" },
  { id: "methods", label: "Methods & Sources" },
];
const CLASS = "__class";

const params = new URLSearchParams(location.search);
const root = document.getElementById("msxApp");
const live = document.getElementById("msxLive");

const ws = {
  mode: params.get("demo") === "1" || read(MODE_KEY, "real") === "demo" ? "demo" : "real",
  tab: TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "workspace",
  studentId: params.get("student") || null,
  subject: SUBJECT_IDS.includes(params.get("subject")) ? params.get("subject") : "math",
  year: YEARS.includes(params.get("year")) ? params.get("year") : "2026-27",
  weeks: 6,
  inspectSpec: null, // optional blueprint override { grade, course } when comparing other grades
  activePlanKey: null, // allows viewing group or class plans cleanly in Plan tab
  students: [],
  courses: {},
  academic: [],
  observations: {},
  plans: {},
  bundles: new Map(),
  groupDraft: null,
  importState: null,
  scenario: null,
  editingPlan: null,
  announce(msg) {
    live.textContent = "";
    setTimeout(() => {
      live.textContent = msg;
    }, 30);
  },
};

const bundleFor = (id) => {
  if (!ws.bundles.has(id)) {
    const student = ws.students.find((s) => s.id === id);
    if (!student) return null;
    ws.bundles.set(
      id,
      studentBundle({
        student,
        schoolYear: ws.year,
        academic: ws.academic,
        observations: Object.values(ws.observations).flat(),
        courses: ws.courses[id] || [],
      }),
    );
  }
  return ws.bundles.get(id);
};
const currentStudent = () => ws.students.find((s) => s.id === ws.studentId) || null;
const currentReadiness = () => {
  const targetId = ws.studentId === CLASS ? ws.students[0]?.id : ws.studentId;
  const b = bundleFor(targetId);
  return b ? b.readinessBySubject[ws.subject] : null;
};
const planKey = (targetId, subject) => `${targetId || "class"}|${subject}`;
const currentPlan = () => {
  if (ws.activePlanKey && ws.plans[ws.activePlanKey]) return ws.plans[ws.activePlanKey];
  return ws.plans[planKey(ws.studentId, ws.subject)] || null;
};
const setPlan = (plan, customKey = null) => {
  const k = customKey || ws.activePlanKey || planKey(ws.studentId, ws.subject);
  ws.plans[k] = plan;
  savePlans(ws.mode, ws.plans);
};
const observationsFor = (studentId) => Object.values(ws.observations).flat().filter((o) => o.studentId === studentId);

function setMode(mode) {
  if (ws.mode === mode) return;
  ws.mode = mode;
  write(MODE_KEY, mode);
  ws.bundles.clear();
  ws.groupDraft = null;
  ws.importState = null;
  ws.activePlanKey = null;
  ws.inspectSpec = null;
  load();
  ws.announce(mode === "demo" ? "Fictional demonstration class." : "Your own class, saved on this device only.");
}

function load() {
  if (ws.mode === "demo") {
    ws.students = demoStudents();
    ws.academic = demoAcademic();
  } else {
    ws.students = loadRealStudents();
    ws.academic = loadAcademic("real");
  }
  ws.observations = ws.mode === "demo" ? {} : loadObservations("real");
  ws.plans = loadPlans(ws.mode);
  ws.bundles.clear();
  if (ws.studentId !== CLASS && !ws.students.some((s) => s.id === ws.studentId)) {
    ws.studentId = ws.students[0]?.id ?? null;
  }
  render();
}

function render() {
  const panel = renderPanel();
  clear(root).append(topbar(), yearbar(), tabnav(), h("div", { id: "msxMain" }, panel));
  const focus = document.querySelector(`#msxTab-${ws.tab}`);
  if (focus && document.activeElement?.dataset?.msxTab === "1") focus.focus();
}

function topbar() {
  const modeBtn = (mode, label) =>
    button(label, () => setMode(mode), {
      kind: `msx-mode${ws.mode === mode ? " is-on" : ""}`,
    });
  return h(
    "div",
    { class: "msx-topbar no-print" },
    h("div", { class: "msx-modes", role: "group", "aria-label": "Which class" }, modeBtn("real", "My class"), modeBtn("demo", "Demonstration class")),
    h(
      "div",
      { class: "msx-subject-pills", role: "group", "aria-label": "Active subject" },
      SUBJECT_IDS.map((id) =>
        h(
          "button",
          {
            type: "button",
            class: `msx-subject-pill${ws.subject === id ? " is-on" : ""}`,
            "aria-pressed": String(ws.subject === id),
            on: {
              click: () => {
                ws.subject = id;
                ws.inspectSpec = null;
                ws.activePlanKey = null;
                ws.scenario = null;
                render();
              },
            },
          },
          SUBJECTS[id].short,
        ),
      ),
    ),
    h("p", { class: "msx-privacy" }, "Browser-local · Nothing uploaded"),
  );
}

function yearbar() {
  return h(
    "div",
    { class: "msx-yearbar no-print" },
    h(
      "div",
      { class: "msx-yearbar-controls" },
      select(
        YEARS.map((y) => ({ value: y, label: y })),
        {
          id: "msxYear",
          value: ws.year,
          label: "School year",
          onChange: (v) => {
            ws.year = v;
            ws.bundles.clear();
            ws.groupDraft = null;
            render();
          },
        },
      ),
    ),
    h(
      "p",
      { class: "msx-hint" },
      "Phase 1 (2026-27, spring 2027): Grades 3-8 Math & ELA/L move to MSTAR. Phase 2 (2027-28): Grade 10 ELA/L, Science 5 & 8, Social Studies 8, Life Science & American Government.",
    ),
  );
}

function tabnav() {
  return h(
    "nav",
    { class: "msx-tabs no-print", "aria-label": "Lab sections" },
    h(
      "div",
      { role: "tablist", "aria-label": "Lab sections", class: "msx-tablist" },
      TABS.map((t, i) =>
        h(
          "button",
          {
            type: "button",
            role: "tab",
            id: `msxTab-${t.id}`,
            "aria-selected": String(ws.tab === t.id),
            "aria-controls": "msxPanel",
            tabindex: ws.tab === t.id ? "0" : "-1",
            class: `msx-tab${ws.tab === t.id ? " is-on" : ""}`,
            "data-msx-tab": "1",
            on: {
              click: () => go(t.id),
              keydown: (e) => {
                const to = {
                  ArrowRight: (i + 1) % TABS.length,
                  ArrowLeft: (i - 1 + TABS.length) % TABS.length,
                  Home: 0,
                  End: TABS.length - 1,
                }[e.key];
                if (to === undefined) return;
                e.preventDefault();
                go(TABS[to].id, true);
              },
            },
          },
          t.label,
        ),
      ),
    ),
  );
}

function go(tab, focus = false) {
  ws.tab = tab;
  render();
  if (focus) document.getElementById(`msxTab-${tab}`)?.focus();
  document.getElementById("msxPanel")?.focus?.();
}

function renderPanel() {
  const inner = (() => {
    if (!ws.students.length) return emptyClass();
    switch (ws.tab) {
      case "subject":
        return subjectView();
      case "plan":
        return planView();
      case "groups":
        return groupsView();
      case "progress":
        return progressView();
      case "evidence":
        return evidenceView();
      case "methods":
        return methodsView();
      default:
        return workspaceView();
    }
  })();
  return h(
    "section",
    {
      id: "msxPanel",
      role: "tabpanel",
      "aria-labelledby": `msxTab-${ws.tab}`,
      tabindex: "-1",
      class: "msx-panel",
    },
    banner(),
    inner,
  );
}

function banner() {
  if (ws.mode === "demo")
    return h("div", { class: "msx-banner is-demo", role: "note" }, h("strong", {}, "Fictional demonstration. "), DEMO_BANNER);
  return h(
    "div",
    { class: "msx-banner", role: "note" },
    h("strong", {}, `${ws.students.length} student${ws.students.length === 1 ? "" : "s"} from your Teacher Hub roster. `),
    "WIDA results are read directly from the Data Studio store. Academic evidence and plans you create here stay on this device.",
  );
}

function emptyClass() {
  return section(
    "msx-empty",
    "Bring your class in first",
    "This lab reads the roster and WIDA results that the Teacher Hub already holds. Nothing is typed or uploaded twice.",
    h(
      "div",
      { class: "msx-actions" },
      h("a", { class: "btn msx-btn btn-primary", href: "/access-teacher/predictive/" }, "Open the WIDA Data Studio"),
      button("Explore the 12-student demonstration class", () => setMode("demo"), { kind: "btn-secondary" }),
    ),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Workspace
// ---------------------------------------------------------------------------------------------------------

function studentSelect() {
  const opts = [
    ...ws.students.map((s) => {
      const b = bundleFor(s.id);
      const g = b?.grade;
      const ov = b?.wida?.overall;
      return {
        value: s.id,
        label: `${s.name}${g != null ? ` (Gr ${g}` : ""}${ov != null ? `${g != null ? " · " : " ("}WIDA ${ov.toFixed(1)})` : g != null ? ")" : ""}`,
      };
    }),
    { value: CLASS, label: `Whole class (${ws.students.length} students)` },
  ];
  return select(opts, {
    id: "msxStudent",
    value: ws.studentId === CLASS || ws.students.some((s) => s.id === ws.studentId) ? ws.studentId : ws.students[0]?.id,
    label: "Class or student",
    onChange: (v) => {
      ws.studentId = v === CLASS ? CLASS : v;
      ws.activePlanKey = null;
      ws.inspectSpec = null;
      ws.scenario = null;
      ws.editingPlan = null;
      render();
    },
  });
}

function workspaceView() {
  const isClass = ws.studentId === CLASS;
  const bundle = isClass ? null : bundleFor(ws.studentId);
  const r = isClass ? null : currentReadiness();
  return section(
    "msx-workspace",
    isClass ? `Whole-class readiness — ${SUBJECTS[ws.subject].label}` : "Workspace",
    "Choose a class or student, inspect the published MSTAR test anatomy and WIDA language priorities, then generate or update a cycle plan.",
    h(
      "div",
      { class: "msx-selectors no-print" },
      studentSelect(),
      select(
        SUBJECT_IDS.map((id) => ({ value: id, label: SUBJECTS[id].label })),
        {
          id: "msxSubject",
          value: ws.subject,
          label: "Subject",
          onChange: (v) => {
            ws.subject = v;
            ws.inspectSpec = null;
            ws.activePlanKey = null;
            ws.scenario = null;
            render();
          },
        },
      ),
      select(
        CYCLE_WEEKS.map((w) => ({ value: w, label: `${w} weeks` })),
        { id: "msxWeeks", value: ws.weeks, label: "Plan cycle", onChange: (v) => ((ws.weeks = Number(v)), render()) },
      ),
      courseSelect(r),
    ),
    glanceBand(r, isClass),
    isClass ? classWorkspace() : studentWorkspace(bundle, r),
  );
}

/** High-school course selector: in grades 9-12 the course decides which state test applies. */
function courseSelect(r) {
  const grade = r?.grade ?? null;
  if (!isHighSchool(grade)) return null;
  const options = HS_COURSE_OPTIONS.map((c) => ({ value: c.id, label: c.label }));
  return select([{ value: "", label: "No course selected" }, ...options], {
    id: "msxCourse",
    value: ws.courses[ws.studentId]?.[0] || "",
    label: "Course (grades 9-12)",
    onChange: (v) => {
      ws.courses = { ...ws.courses, [ws.studentId]: v ? [v] : [] };
      ws.inspectSpec = null;
      ws.bundles.clear();
      render();
    },
  });
}

function studentWorkspace(bundle, r) {
  if (!bundle || !r) return note("Choose a student.", "warn");
  const observations = observationsFor(ws.studentId);
  const completeness = r.completeness;
  const activeCourse = ws.courses[ws.studentId]?.[0] || null;
  const composites = r.wida.record?.composites || {};
  const oral = composites.Oral?.level ?? null;
  const literacy = composites.Literacy?.level ?? null;
  return h(
    "div",
    { class: "msx-stack" },
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Evidence readiness & diagnostic synthesis",
        h(
          "div",
          { class: "msx-readiness-row" },
          evidenceRing({ have: completeness.have, total: completeness.total, label: completeness.label }),
          h(
            "div",
            {},
            h("p", { class: `msx-readiness is-${completeness.label.toLowerCase().replace(/\s+/g, "-")}` }, completeness.label),
            h("p", { class: "msx-hint" }, `${completeness.have} of ${completeness.total} evidence points on file.`),
          ),
        ),
        completeness.missing.length
          ? h("ul", { class: "msx-tight" }, completeness.missing.map((m) => h("li", {}, m.label)))
          : h("p", {}, "Every WIDA domain and prior academic evidence point checked by this lab is on file."),
        h(
          "div",
          { class: "msx-note" },
          h("strong", {}, `Content vs language signal: ${r.differentiation.label}. `),
          r.differentiation.text,
        ),
        r.academic
          ? h(
              "p",
              { class: "msx-hint" },
              `Prior academic record: ${r.academic.kind} ${r.academic.year} — ${r.standing.label}${r.academic.score ? ` (scale ${r.academic.score})` : ""}.`,
            )
          : h("p", { class: "msx-hint" }, "No prior academic score on file for this subject yet."),
        button("Manage or import academic evidence", () => go("evidence"), { kind: "btn-quiet" }),
      ),
      card(
        "WIDA 4-domain profile",
        r.wida.hasData
          ? h(
              "div",
              {},
              levelRibbon({ levels: r.wida.levels }),
              bandLegend(),
              oral != null && literacy != null
                ? h(
                    "p",
                    { class: "msx-hint", style: "margin-top:8px" },
                    `Composites: Overall ${r.wida.overall?.toFixed(1) ?? "—"} (${r.band.label}) · Oral ${oral.toFixed(1)} · Literacy ${literacy.toFixed(1)}${Math.abs(oral - literacy) >= 1.0 ? ` (${(oral - literacy > 0 ? "Oral exceeds Literacy" : "Literacy exceeds Oral")} by ${Math.abs(oral - literacy).toFixed(1)} levels — leverage oral rehearsal before written CRs)` : ""}.`,
                  )
                : null,
              h(
                "p",
                { class: "msx-hint" },
                `${r.wida.record.assessmentType.replace("_", " ")} ${r.wida.academicYear} · Grade ${r.wida.grade ?? "not recorded"} (${widaCluster(r.wida.grade)}) · ${r.wida.verified ? "verified against score report" : "not yet verified"}.`,
              ),
            )
          : h("p", {}, "No WIDA result on file. Add one in the Data Studio; this lab reads it automatically."),
      ),
    ),
    subjectCards(bundle, activeCourse),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Demonstrated language strengths",
        r.strengths.length
          ? h("ul", {}, r.strengths.map((sItem) => h("li", {}, sItem.text)))
          : h("p", {}, "No domain is at 3.5 or above yet, so instruction anchors grade-level thinking in visual models and structured frames first."),
      ),
      card(
        `MSTAR priorities in ${SUBJECTS[ws.subject].label}`,
        r.priorities.length
          ? h(
              "ul",
              { class: "msx-priorities" },
              r.priorities.map((p) => {
                const std = standardsFor(p.demand, { subject: ws.subject, grade: r.grade });
                return h(
                  "li",
                  {},
                  h("strong", {}, p.demand.label),
                  " ",
                  codePill(p.demand.blueprint.toUpperCase(), p.demand.blueprint === "content" ? "navy" : "coral"),
                  std.codes.length ? " " : null,
                  codeList(std.codes, "teal"),
                  h("p", { class: "msx-hint" }, p.basis),
                );
              }),
            )
          : h("p", {}, "No catalogued demand sits above this student's WIDA profile in this subject. Maintain grade-level rigor and monitor independent transfer."),
      ),
    ),
    h(
      "div",
      { class: "msx-actions" },
      button(ws.plans[planKey(ws.studentId, ws.subject)] ? "Review & edit instructional plan" : `Generate ${ws.weeks}-week MSTAR plan`, () => {
        ws.activePlanKey = planKey(ws.studentId, ws.subject);
        if (!ws.plans[ws.activePlanKey]) {
          const plan = buildPlan({
            student: currentStudent(),
            readiness: r,
            weeks: ws.weeks,
            subject: ws.subject,
            grade: r.grade,
            synthetic: ws.mode === "demo",
          });
          setPlan(plan, ws.activePlanKey);
          ws.announce("Plan created. Review and customize before printing.");
        }
        go("plan");
      }, { kind: "btn-primary" }),
      button("Inspect full MSTAR blueprint & diagnostics", () => go("subject"), { kind: "btn-secondary" }),
      button("Explore what-if scenario", () => go("progress"), { kind: "btn-secondary" }),
      observations.length ? note(`${observations.length} classroom observation${observations.length === 1 ? "" : "s"} recorded.`, "info") : null,
    ),
  );
}

function subjectCards(bundle, activeCourse = null) {
  return h(
    "div",
    { class: "msx-subject-grid" },
    SUBJECT_IDS.map((id) => {
      const r = bundle.readinessBySubject[id];
      const top = r.priorities[0];
      const std = top ? standardsFor(top.demand, { subject: id, grade: r.grade }) : null;
      return h(
        "article",
        { class: `msx-card msx-subject${ws.subject === id ? " is-on" : ""}` },
        h(
          "div",
          {},
          h(
            "div",
            { class: "msx-subject-head" },
            h("h3", {}, SUBJECTS[id].label),
            r.applicable?.status === "scheduled"
              ? pill(r.applicable.entry.short, "active")
              : pill(r.applicable?.status === "none" ? "Readiness only" : r.applicable?.status || "Readiness only", "quiet"),
          ),
          subjectFormStrip(id, r.grade, id === "math" ? activeCourse : null),
          top
            ? h(
                "div",
                { class: "msx-stack-tight" },
                h(
                  "p",
                  {},
                  h("strong", {}, top.demand.label),
                  h("span", { class: "msx-hint" }, ` — #1 priority (${r.priorities.length} total)`),
                ),
                std?.codes?.length ? codeList(std.codes, "teal") : null,
              )
            : h("p", {}, "All demands within current WIDA profile."),
          h("p", { class: "msx-hint", style: "margin-top:6px" }, `Prior standing: ${r.standing.label}`),
        ),
        h(
          "div",
          { class: "msx-actions" },
          button("Inspect blueprint & demands", () => {
            ws.subject = id;
            ws.inspectSpec = null;
            ws.activePlanKey = null;
            ws.editingPlan = null;
            go("subject");
          }, { kind: ws.subject === id ? "btn-secondary" : "btn-quiet", ariaLabel: `Open ${SUBJECTS[id].label} blueprint and demands` }),
        ),
      );
    }),
  );
}

function classWorkspace() {
  const dist = classDistribution(ws.students);
  const bundles = Object.fromEntries(ws.students.map((st) => [st.id, bundleFor(st.id)]));
  const sampleGrade = bundles[ws.students[0]?.id]?.grade ?? 6;
  const demandCounts = (DEMANDS[ws.subject] || []).map((d) => {
    const count = ws.students.filter((st) =>
      bundles[st.id]?.readinessBySubject?.[ws.subject]?.limiting?.some((x) => x.demand.id === d.id),
    ).length;
    const std = standardsFor(d, { subject: ws.subject, grade: sampleGrade });
    return {
      id: d.id,
      label: d.label,
      blueprint: d.blueprint,
      code: std.codes.slice(0, 2).join(", "),
      count,
    };
  }).sort((a, b) => b.count - a.count);

  const rows = ws.students.map((st) => {
    const b = bundles[st.id];
    const r = b.readinessBySubject[ws.subject];
    const top = r?.priorities?.[0];
    const std = top ? standardsFor(top.demand, { subject: ws.subject, grade: r.grade }) : null;
    return [
      button(st.name, () => {
        ws.studentId = st.id;
        ws.activePlanKey = null;
        render();
      }, { kind: "btn-quiet", ariaLabel: `Open ${st.name} workspace` }),
      `Gr ${b.grade ?? "—"}`,
      b.wida.overall != null ? `${b.wida.overall.toFixed(1)} (${r.band.label})` : "No WIDA",
      r?.applicable?.entry?.short || "Readiness only",
      top
        ? h("span", {}, h("strong", {}, top.demand.label), " ", std?.codes?.length ? codeList(std.codes.slice(0, 2), "teal") : null)
        : "Within profile",
      r?.differentiation?.label ?? "—",
      r?.completeness?.label ?? "—",
    ];
  });

  return h(
    "div",
    { class: "msx-stack" },
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "WIDA proficiency distribution",
        dist.missing ? note(`${dist.missing} student${dist.missing === 1 ? " has" : "s have"} no WIDA result on file.`, "warn") : null,
        classBandChart({ groups: dist.groups, missing: dist.missing, total: ws.students.length }),
        bandLegend(),
      ),
      card(
        `Whole-class MSTAR actions — ${SUBJECTS[ws.subject].label}`,
        h("p", {}, "Target the two MSTAR language demands shared by the highest share of your roster, or build flexible small groups matched on shared demand + WIDA band."),
        h(
          "div",
          { class: "msx-actions" },
          button(`Generate ${ws.weeks}-week class plan`, () => {
            const plan = buildClassPlan({ students: ws.students, bundles, weeks: ws.weeks, subject: ws.subject });
            const k = planKey(CLASS, ws.subject);
            ws.activePlanKey = k;
            setPlan(plan, k);
            ws.studentId = CLASS;
            go("plan");
          }, { kind: "btn-primary" }),
          button("Build flexible groups", () => go("groups"), { kind: "btn-secondary" }),
          button("Export class CSV", () => {
            download(
              `mstar-class-summary-${ws.subject}-${ws.year}.csv`,
              toCSV(CLASS_SUMMARY_HEADERS, classSummaryRows(bundles, ws.students, ws.subject)),
              "text/csv",
            );
          }, { kind: "btn-secondary" }),
        ),
      ),
    ),
    card(
      `Class-wide MSTAR demand bottlenecks — ${SUBJECTS[ws.subject].label}`,
      classBottleneckChart({ rows: demandCounts, total: ws.students.length }),
    ),
    dataTable(
      `Roster readiness matrix: ${SUBJECTS[ws.subject].label} (${ws.year})`,
      ["Student", "Grade", "WIDA overall", "Applicable test", "#1 MSTAR priority & code", "Content vs language", "Evidence"],
      rows,
    ),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Subject & MSTAR Blueprint Studio
// ---------------------------------------------------------------------------------------------------------

function subjectView() {
  const r = currentReadiness();
  const student = currentStudent() || ws.students[0];
  if (!r || !student) return note("Choose a student in the Workspace.", "warn");
  const entry = r.applicable?.entry || null;
  const availability = forecastAvailability({ subjectEntry: entry, wida: r.wida });
  const gaps = scoringGaps(entry);
  return h(
    "div",
    { class: "msx-stack" },
    h(
      "div",
      { class: "msx-section-head" },
      h("h2", { tabindex: "-1" }, `${SUBJECTS[ws.subject].label} Blueprint & Language Demands — ${student.name}`),
      h("p", { class: "msx-lead" }, `${transitionNote(ws.subject, r.grade ?? 7, ws.year)} ${r.applicable?.note || ""}`),
    ),
    blueprintPanel(r, entry),
    h(
      "div",
      { class: "msx-grid-2" },
      card("Applicable state assessment", assessmentCardBody(entry)),
      card(
        "Psychometric forecast gate",
        h(
          "div",
          { class: "msx-stack-tight" },
          availability.rows.map((row) =>
            h(
              "p",
              { class: "msx-ladder-row" },
              h("strong", {}, `Level ${row.level}: ${row.label}`),
              pill(row.status, row.status === "available" ? "active" : "quiet"),
              h("span", { class: "msx-hint" }, row.reason),
            ),
          ),
        ),
        button("Inspect model acceptance rules", () => go("methods"), { kind: "btn-quiet" }),
      ),
    ),
    card(
      `MSTAR language demand matrix — ${SUBJECTS[ws.subject].label}`,
      h(
        "p",
        { class: "msx-hint" },
        "Each row maps a published test demand to its Maryland standard cluster, WIDA ELD Key Language Use, 4-domain load (0–3 pips), and this student's WIDA domain profile. Thresholds are planning prompts, never cut scores.",
      ),
      demandMatrix({
        rows: r.demands.map((d) => {
          const std = standardsFor(d.demand, { subject: ws.subject, grade: r.grade });
          return {
            label: d.demand.label,
            code: std.codes.slice(0, 2).join(" · "),
            needs: Object.fromEntries((d.demand.needs.domains || []).map((x) => [x, d.demand.needs.level])),
          };
        }),
        levels: r.wida.levels,
        caption: `WIDA profile vs ${SUBJECTS[ws.subject].label} language demand thresholds`,
      }),
      dataTable(
        `Language demands & Maryland standards: ${SUBJECTS[ws.subject].label}`,
        ["Demand & WIDA KLU", "Blueprint claim", "Domain load", "Maryland standard codes", "Planning threshold", "Student signal"],
        r.demands.map((d) => {
          const std = standardsFor(d.demand, { subject: ws.subject, grade: r.grade });
          return [
            h("span", {}, h("strong", {}, d.demand.label), h("br", {}), h("span", { class: "msx-hint" }, `WIDA: ${d.demand.klu.join(", ")} (${d.demand.modes.join(", ")})`)),
            codePill(d.demand.blueprint.toUpperCase(), d.demand.blueprint === "content" ? "navy" : "coral"),
            loadPips(d.demand.loads),
            std.codes.length ? codeList(std.codes, "teal") : h("span", { class: "msx-hint" }, std.academic),
            `${d.demand.needs.level.toFixed(1)} in ${d.demand.needs.domains.join(" & ")}`,
            h(
              "span",
              { class: `msx-status-pill is-${d.status}` },
              d.status === "may-limit" ? "May limit" : d.status === "not-limiting" ? "Within profile" : "Unknown",
            ),
          ];
        }),
      ),
    ),
    card(
      "Paired visual vs written diagnostic tasks",
      h(
        "p",
        { class: "msx-hint" },
        "Hold the grade-level Maryland cognitive demand steady while varying the English production load. Comparing Task A and Task B separates conceptual need from expressive English need.",
      ),
      h(
        "div",
        { class: "msx-stack" },
        r.demands.map((d) =>
          pairedDiagnosticCard({
            demandRow: d,
            standardInfo: standardsFor(d.demand, { subject: ws.subject, grade: r.grade }),
            subject: ws.subject,
          }),
        ),
      ),
    ),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Prior academic evidence",
        r.academic
          ? definitionList([
              ["Assessment", `${r.academic.kind} ${r.academic.year}`],
              ["Standing", r.standing.label],
              [
                "Reported values",
                [
                  r.academic.level != null ? `Level ${r.academic.level}` : null,
                  r.academic.score != null ? `Scale ${r.academic.score}` : null,
                  r.academic.percent != null ? `${r.academic.percent}%` : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—",
              ],
              ["Verified", r.academic.verified ? "Yes" : "Not yet"],
            ])
          : h("p", {}, "No academic result on file for this subject."),
        button("Add or import academic evidence", () => go("evidence"), { kind: "btn-secondary" }),
      ),
      card(
        "Aligned Language Page practice resources",
        h(
          "ul",
          { class: "msx-resources" },
          resourcesFor({ subject: ws.subject, grade: r.grade, limit: 4 }).map((res) =>
            h("li", {}, h("a", { href: res.url }, res.title), h("p", { class: "msx-hint" }, res.why)),
          ),
        ),
      ),
    ),
    gaps.length
      ? card(
          "Published boundaries & unknown parameters",
          h("ul", {}, gaps.map((g) => h("li", {}, h("strong", {}, g.what), " — ", g.why))),
        )
      : null,
    resultSection(r, availability),
  );
}

/** "MSTAR at a glance": applicable assessment, blueprint anatomy and 4-year phase-in strip. */
function glanceBand(r, isClass) {
  if (isClass) {
    const dist = classDistribution(ws.students);
    const sampleGrade = bundleFor(ws.students[0]?.id)?.grade ?? 6;
    const form = formFor({ subject: ws.subject, grade: sampleGrade });
    const timeline = timelineFor({ subject: ws.subject, grade: sampleGrade, schoolYear: ws.year });
    return h(
      "section",
      { class: "msx-glance", "aria-label": "Class at a glance" },
      h("p", { class: "msx-glance-kicker" }, `${SUBJECTS[ws.subject].label} · Class at a glance (${ws.year})`),
      statRow([
        statTile({
          label: "Roster size",
          value: `${ws.students.length} students`,
          badge: ws.mode === "demo" ? "DEMO" : "LOCAL",
          detail: dist.missing ? `${dist.missing} missing WIDA score report.` : "All students have WIDA records on file.",
        }),
        statTile({
          label: `Grade ${sampleGrade} blueprint`,
          value: form.known ? `${form.points} pts · ${form.minutes ? `${form.minutes}m` : form.items}` : "Phase 2 (2027-28)",
          tone: form.known ? "teal" : "",
          detail: form.known
            ? `${form.claims.map((c) => `${c.label} ${c.share}%`).join(" · ")} (${form.crPoints} CR pts).`
            : form.reason,
        }),
        statTile({
          label: "Planning cycle",
          value: `${ws.weeks} weeks`,
          detail: "Readiness Level A active; probability gates B & C closed.",
        }),
      ]),
      phaseTimeline({ rows: timeline.rows, note: timeline.note }),
    );
  }
  if (!r) return null;
  const entry = r.applicable?.entry || null;
  const activeCourse = ws.courses[ws.studentId]?.[0] || null;
  const form = formFor({ subject: ws.subject, grade: r.grade, course: activeCourse });
  const line = assessmentLine({ entry, schoolYear: ws.year, grade: r.grade });
  const timeline = timelineFor({ subject: ws.subject, grade: r.grade, schoolYear: ws.year, courses: ws.courses[ws.studentId] || [] });
  const crShare = form.known && form.points ? Math.round(((form.crPoints || 0) / form.points) * 100) : 0;
  return h(
    "section",
    { class: "msx-glance", "aria-label": "Assessment at a glance" },
    h("p", { class: "msx-glance-kicker" }, `${SUBJECTS[ws.subject].label} · Grade ${r.grade ?? "—"} at a glance (${ws.year})`),
    statRow([
      statTile({
        label: "Applicable test",
        value: entry ? entry.short : "Readiness only",
        badge: entry?.family || "NO TEST",
        tone: entry?.family === "MSTAR" ? "teal" : "",
        detail: line.text,
      }),
      statTile({
        label: "Published form",
        value: form.known ? `${form.points} points` : "Rubric / readiness",
        badge: form.known && form.minutes ? `${form.minutes} MIN` : null,
        detail: form.known
          ? `${form.items} items · ${form.claims.map((c) => `${c.label} ${c.share}%`).join(", ")}.`
          : form.reason,
      }),
      statTile({
        label: "Expressive CR load",
        value: form.known ? `${form.crPoints} pts (${crShare}%)` : `${r.priorities.length} priorities`,
        tone: form.known && crShare >= 30 ? "coral" : "",
        detail: form.known
          ? ws.subject === "math"
            ? "Human-scored Reasoning & Modeling CRs with embedded Drawing Box."
            : `Holistic Writing (${form.writingStandards || "W.1-W.3"}): 4 Expression + 3 Conventions.`
          : `${r.priorities.length} language demand${r.priorities.length === 1 ? "" : "s"} above current WIDA profile.`,
      }),
      statTile({
        label: "Forecast tier",
        value: "Level A · Readiness",
        detail: "Levels B & C remain locked until post-2027 MSTAR outcomes pass validation.",
      }),
    ]),
    phaseTimeline({ rows: timeline.rows, note: timeline.note }),
  );
}

/** Slim blueprint claim strip for the 4 Workspace Subject Cards. */
function subjectFormStrip(subject, grade, course = null) {
  const form = formFor({ subject, grade, course });
  if (!form.known) {
    return h(
      "p",
      { class: "msx-hint" },
      subject === "science" || subject === "social"
        ? "Transitions to MSTAR in 2027-28; language demands & rubrics ready."
        : "Select a course or tested grade to chart blueprint weights.",
    );
  }
  return h(
    "div",
    { class: "msx-strip-wrap" },
    claimStrip({
      claims: form.claims,
      ariaLabel: `${SUBJECTS[subject].label} ${form.family} form: ${form.claims.map((c) => `${c.label} ${c.share}%`).join(", ")}, ${form.points} points.`,
    }),
    h(
      "p",
      { class: "msx-hint" },
      `${form.points} pts${form.minutes ? ` · ${form.minutes} min` : ""} · ${form.items} items · ${form.crPoints} CR pts`,
    ),
  );
}

/** Interactive Blueprint Studio: grade/course comparator, adaptive architecture, claims, clusters, standards, rubrics & tools. */
function blueprintPanel(r, entry) {
  const studentCourse = ws.courses[ws.studentId]?.[0] || null;
  const specGrade = ws.inspectSpec?.grade ?? r.grade;
  const specCourse = ws.inspectSpec ? ws.inspectSpec.course || null : studentCourse;
  const isInspectingOther =
    ws.inspectSpec != null && (ws.inspectSpec.grade !== r.grade || (ws.inspectSpec.course || null) !== studentCourse);

  const form = formFor({ subject: ws.subject, grade: specGrade, course: specCourse });
  const rubric = rubricFor({ subject: ws.subject, grade: specGrade, course: specCourse });
  const tools = toolsPolicyFor({ subject: ws.subject, grade: specGrade, course: specCourse });
  const shifts = mstarShiftFor({ subject: ws.subject, grade: specGrade });
  const balance = form.known ? claimsBalance(form.claims) : null;
  const options = BLUEPRINT_SPEC_OPTIONS[ws.subject] || [];

  return card(
    "Official MSDE Test Blueprint, Standards & Scoring Architecture",
    options.length
      ? h(
          "div",
          { class: "msx-grade-switcher no-print", role: "group", "aria-label": "Inspect blueprint by grade or course" },
          h("span", { class: "msx-grade-switcher-label" }, "Compare MSDE blueprints:"),
          options.map((opt) => {
            const active =
              (opt.course && specCourse === opt.course) || (!opt.course && !specCourse && Number(specGrade) === opt.grade);
            return h(
              "button",
              {
                type: "button",
                class: `msx-grade-btn${active ? " is-on" : ""}`,
                "aria-pressed": String(active),
                on: {
                  click: () => {
                    ws.inspectSpec =
                      opt.grade === r.grade && (opt.course || null) === studentCourse
                        ? null
                        : { grade: opt.grade, course: opt.course || null };
                    render();
                  },
                },
              },
              opt.label,
            );
          }),
          isInspectingOther
            ? button(`Reset to student (Gr ${r.grade ?? "—"})`, () => {
                ws.inspectSpec = null;
                render();
              }, { kind: "btn-quiet" })
            : null,
        )
      : null,
    isInspectingOther
      ? note(
          `Viewing the published ${form.family} ${specCourse ? specCourse.toUpperCase() : `Grade ${specGrade}`} blueprint for comparison. This student's own grade is Grade ${r.grade ?? "—"}.`,
          "info",
        )
      : null,
    h(
      "div",
      { class: "msx-assess-head" },
      h(
        "div",
        {},
        h(
          "h4",
          {},
          form.known
            ? `${form.family} ${SUBJECTS[ws.subject].label} — ${specCourse ? options.find((o) => o.course === specCourse)?.label || specCourse : `Grade ${specGrade}`}`
            : entry
              ? entry.label
              : `No Maryland state test at Grade ${specGrade ?? "—"}`,
        ),
        h(
          "p",
          { class: "msx-hint" },
          `${assessmentLine({ entry, schoolYear: ws.year, grade: r.grade }).text} ${widaCluster(specGrade)}.`,
        ),
      ),
      form.known ? pill(`${form.family} · ${form.version}`, form.family === "MSTAR" ? "active" : "quiet") : entry ? pill(entry.family, "quiet") : null,
    ),
    form.known
      ? h(
          "div",
          { class: "msx-stack" },
          adaptiveArchitecture({ form }),
          claimBar({
            claims: form.claims,
            points: form.points,
            minutes: form.minutes,
            items: `${form.items} items`,
            title: `${form.family} reporting category weights`,
          }),
          statRow([
            statTile({ label: "Total points", value: `${form.points} pts`, badge: `${form.items} items`, detail: form.sessions || "Operational form." }),
            statTile({
              label: "Testing time",
              value: form.minutes ? `${form.minutes} min` : "Sectioned",
              detail: form.minutes === 120 ? "Three 40-minute blocks (~25% shorter than legacy MCAP)." : form.minutes === 210 ? "3.5 hours total operational testing time." : "See MSDE high-school administration manual.",
            }),
            statTile({
              label: "Constructed response",
              value: `${form.crPoints} pts (${Math.round((form.crPoints / form.points) * 100)}%)`,
              tone: "coral",
              detail: ws.subject === "math" ? "Human-scored Reasoning & Modeling items with Drawing Box." : `Holistic Writing across ${form.writingStandards}.`,
            }),
            statTile({
              label: "Cut scores & levels",
              value: form.family === "MSTAR" ? "Not yet set" : "4 MCAP levels",
              detail: form.family === "MSTAR" ? "Set after inaugural spring 2027 sitting." : "Reported as MCAP Levels 1 to 4.",
            }),
          ]),
          formatChips(form.formats),
          form.clusters.length
            ? clusterBars({ clusters: form.clusters, title: "Content reporting category: Maryland standard clusters" })
            : null,
          form.subclaims.length
            ? rangeBars({ rows: form.subclaims, max: 32, title: "Reading reporting category: RI & RL sub-claim ranges" })
            : null,
          ws.subject === "math" && !specCourse ? mathStandardsGrid({ grade: specGrade }) : null,
          h("ul", { class: "msx-tight" }, form.notes.map((n) => h("li", {}, n))),
          balance && !balance.whole
            ? note(`Published shares sum to ${balance.share}%; displayed verbatim without re-normalizing.`, "warn")
            : null,
        )
      : h(
          "div",
          { class: "msx-stack-tight" },
          note(form.reason, "info"),
          statRow(MSTAR_FORM_FACTS.map((f) => statTile({ label: f.label, value: f.value, detail: f.detail }))),
        ),
    toolsCard(tools),
    rubricCard(rubric),
    h(
      "div",
      {},
      h("h4", {}, "What shifts from legacy MCAP to MSTAR"),
      shiftStrip(shifts),
    ),
    details(
      "Program-wide MSTAR facts (MSDE Transition Notice, Sept 2026)",
      h("ul", {}, MSTAR_FORM_FACTS.map((f) => h("li", {}, h("strong", {}, `${f.label}: ${f.value}`), ` — ${f.detail}`))),
    ),
  );
}

function assessmentCardBody(entry) {
  if (!entry)
    return h(
      "div",
      {},
      h(
        "p",
        {},
        "No state assessment applies to this subject at this grade in this school year. The lab provides full WIDA-to-Maryland standards readiness and planning without inventing a test prediction.",
      ),
    );
  return h(
    "div",
    {},
    h("p", {}, h("strong", {}, entry.label)),
    definitionList([
      ["Program family", `${entry.family}${entry.family === "MSTAR" ? " — replaces MCAP" : " — legacy program transitioning to MSTAR"}`],
      ["Schedule", assessmentLine({ entry, schoolYear: ws.year, grade: null }).text.split(" — ")[1] || "not published"],
      ["Performance levels", entry.levels.known ? "Four MCAP levels read from score reports" : "Unpublished until post-spring-2027 standard setting"],
    ]),
  );
}

function resultSection(r, availability) {
  return card(
    "Permitted analytical claims today",
    h(
      "ul",
      {},
      h("li", {}, `Level A — WIDA-to-MSTAR Readiness: ${r.wida.hasData ? "active" : "needs WIDA score"} (blueprint alignment, demand matrix, paired diagnostics and cycle plan).`),
      h("li", {}, `Level B — Historical Cross-Test Forecast: closed — ${availability.rows.find((x) => x.id === "historical").reason}`),
      h("li", {}, `Level C — Validated MSTAR Forecast: closed — ${availability.rows.find((x) => x.id === "mstar").reason}`),
    ),
    h("p", { class: "msx-hint" }, OFFICIAL_NOTE),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Plan Studio
// ---------------------------------------------------------------------------------------------------------

const lines = (text) =>
  String(text || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

function editableBlock(label, id, value, onChange, rows = 4) {
  return h(
    "div",
    { class: "msx-field-wrap" },
    h("label", { class: "msx-field", for: id }, h("span", { class: "msx-field-label" }, label)),
    h("textarea", {
      id,
      class: "msx-textarea",
      rows,
      value,
      on: {
        change: (e) => onChange(e.target.value),
      },
    }),
  );
}

function planView() {
  const isClass = ws.studentId === CLASS;
  const r = currentReadiness();
  const student = currentStudent();
  if (!isClass && (!student || !r)) return note("Choose a student or Whole class in the Workspace.", "warn");
  const plan = currentPlan();
  if (!plan)
    return section(
      "msx-plan-empty",
      "No instructional plan generated yet",
      isClass ? `Whole class · ${SUBJECTS[ws.subject].label}` : `${student.name} · ${SUBJECTS[ws.subject].label}`,
      button(`Generate ${ws.weeks}-week plan`, () => {
        if (isClass) {
          const bundles = Object.fromEntries(ws.students.map((st) => [st.id, bundleFor(st.id)]));
          const cp = buildClassPlan({ students: ws.students, bundles, weeks: ws.weeks, subject: ws.subject });
          ws.activePlanKey = planKey(CLASS, ws.subject);
          setPlan(cp, ws.activePlanKey);
        } else {
          const p = buildPlan({
            student,
            readiness: r,
            weeks: ws.weeks,
            subject: ws.subject,
            grade: r.grade,
            synthetic: ws.mode === "demo",
          });
          ws.activePlanKey = planKey(ws.studentId, ws.subject);
          setPlan(p, ws.activePlanKey);
        }
        render();
      }, { kind: "btn-primary" }),
      h("p", { class: "msx-hint" }, "Built directly from the MSTAR blueprint standards, holistic rubric look-fors and WIDA demand thresholds. Every section is editable."),
    );

  const obs = plan.studentId ? observationsFor(plan.studentId) : [];
  const fade = fadeAdvice(plan, obs);
  const familyEN = familySummary(plan, "en");
  const familyES = familySummary(plan, "es");
  const bundle = plan.studentId ? bundleFor(plan.studentId) : null;
  const crossBrief = bundle
    ? crossContentBrief({
        math: bundle.readinessBySubject.math?.priorities || [],
        ela: bundle.readinessBySubject.ela?.priorities || [],
        science: bundle.readinessBySubject.science?.priorities || [],
        social: bundle.readinessBySubject.social?.priorities || [],
        weeks: plan.weeks,
      })
    : null;
  const rubric = rubricFor({ subject: plan.subject, grade: plan.grade });
  const update = (patch) => setPlan({ ...currentPlan(), ...patch, updatedAt: new Date().toISOString() });

  return h(
    "div",
    { class: "msx-stack" },
    h(
      "div",
      { class: "msx-section-head" },
      h(
        "div",
        { class: "msx-pill-row" },
        pill(plan.kind === "group" ? "Small-group plan" : plan.kind === "class" ? "Whole-class plan" : "Individual student plan", "active"),
        " ",
        plan.assessment ? pill(plan.assessment, "quiet") : pill("Instructional readiness", "quiet"),
      ),
      h("h2", { tabindex: "-1" }, `${plan.studentName} — ${plan.subjectLabel} (${plan.weeks}-Week Cycle)`),
      h("p", { class: "msx-lead" }, `Starts ${plan.startDate} · Grade ${plan.grade} · ${plan.order}.${plan.note ? ` ${plan.note}` : ""}`),
      plan.synthetic ? note("This plan uses fictional demonstration data.", "warn") : null,
    ),
    h(
      "div",
      { class: "msx-actions no-print" },
      !plan.kind
        ? select(
            CYCLE_WEEKS.map((w) => ({ value: w, label: `${w} weeks` })),
            {
              id: "msxPlanWeeks",
              value: plan.weeks,
              label: "Cycle length",
              onChange: (v) => {
                const fresh = buildPlan({
                  student,
                  readiness: r,
                  weeks: Number(v),
                  subject: ws.subject,
                  grade: r.grade,
                  startDate: plan.startDate,
                  synthetic: ws.mode === "demo",
                });
                setPlan({ ...fresh, note: plan.note });
                render();
              },
            },
          )
        : null,
      h(
        "div",
        { class: "msx-field-wrap" },
        h("label", { class: "msx-field", for: "msxStart" }, h("span", { class: "msx-field-label" }, "Start date")),
        h("input", {
          id: "msxStart",
          type: "date",
          class: "msx-input",
          value: plan.startDate,
          on: { change: (e) => update({ startDate: e.target.value }) },
        }),
      ),
      button("Print teacher packet", () => printHTML(planHTML(plan)), { kind: "btn-primary" }),
      button("Export JSON", () => download(`mstar-plan-${slug(plan.studentName)}.json`, planJSON(plan), "application/json"), { kind: "btn-secondary" }),
      button("Export CSV", () => download(`mstar-plan-${slug(plan.studentName)}.csv`, planCSV(plan), "text/csv"), { kind: "btn-secondary" }),
      button("Print family summary (EN)", () => printHTML(familyHTML(familyEN)), { kind: "btn-secondary" }),
      button("Imprimir resumen (ES)", () => printHTML(familyHTML(familyES)), { kind: "btn-secondary" }),
    ),
    card(
      "Cycle roadmap & review checkpoints",
      weeklyRoadmap({ weeklyActions: plan.weeklyActions, reviewDates: plan.reviewDates, weeks: plan.weeks }),
    ),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Evidence & priority demands",
        h(
          "ul",
          { class: "msx-tight" },
          h("li", {}, plan.evidence.wida),
          h("li", {}, plan.evidence.academic),
          h("li", {}, `Evidence completeness: ${plan.evidence.completeness}`),
        ),
        h("h4", {}, "Targeted MSTAR priorities"),
        h(
          "ul",
          {},
          plan.priorities.map((p) =>
            h(
              "li",
              {},
              h("strong", {}, p.label),
              p.blueprint ? " " : null,
              p.blueprint ? codePill(p.blueprint.toUpperCase(), p.blueprint === "content" ? "navy" : "coral") : null,
              ` (${p.className}) — ${p.why}`,
            ),
          ),
        ),
      ),
      card(
        "Maryland standards, vocabulary & frames",
        h(
          "ul",
          { class: "msx-tight" },
          plan.standards.map((sItem) =>
            h(
              "li",
              {},
              sItem.codes?.length ? h("div", { style: "margin-bottom:4px" }, codeList(sItem.codes, "teal")) : null,
              h("span", {}, sItem.academic),
              h("br", {}),
              h("span", { class: "msx-hint" }, sItem.wida),
            ),
          ),
        ),
        h("h4", {}, "High-leverage academic vocabulary"),
        h("ul", { class: "msx-vocab-chips" }, plan.vocabulary.map((w) => h("li", {}, w))),
        plan.studentExamples?.length
          ? h(
              "div",
              {},
              h("h4", {}, "Sentence frames"),
              h(
                "ul",
                { class: "msx-tight" },
                plan.studentExamples.flatMap((ex) => ex.frames || []).map((fr) => h("li", {}, codePill(fr))),
              ),
            )
          : null,
      ),
    ),
    rubric ? card("Target MSDE scoring rubric alignment", rubricCard(rubric)) : null,
    crossBrief?.shared
      ? card(
          "ESOL × Content-Teacher Cross-Subject Coordination Brief",
          h(
            "p",
            {},
            h("strong", {}, `Shared Key Language Use: ${crossBrief.shared.klu}`),
            ` — appears across ${crossBrief.shared.subjects.map((sId) => SUBJECTS[sId].label).join(", ")} for ${plan.studentName}. Carry one routine across blocks instead of four disconnected supports.`,
          ),
          h("h4", {}, "ESOL block move"),
          h("ul", { class: "msx-tight" }, crossBrief.esol.map((line) => h("li", {}, line))),
          h("h4", {}, "Content classroom bridge"),
          h(
            "ul",
            { class: "msx-tight" },
            crossBrief.content.map((c) =>
              h(
                "li",
                {},
                h("strong", {}, `${c.label}: `),
                c.task ? `${c.task.title} — ` : "",
                c.note,
              ),
            ),
          ),
          h("p", { class: "msx-hint" }, crossBrief.caution),
        )
      : null,
    card(
      "Objectives (editable)",
      plan.objectives.map((o, i) =>
        h(
          "div",
          { class: "msx-objective" },
          editableBlock(
            `Content objective ${i + 1}`,
            `msxObjC${i}`,
            o.content,
            (v) => {
              const next = plan.objectives.map((x, j) => (j === i ? { ...x, content: v } : x));
              update({ objectives: next });
            },
            2,
          ),
          editableBlock(
            `Language objective ${i + 1}`,
            `msxObjL${i}`,
            o.language,
            (v) => {
              const next = plan.objectives.map((x, j) => (j === i ? { ...x, language: v } : x));
              update({ objectives: next });
            },
            2,
          ),
        ),
      ),
    ),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Success criteria (editable, one per line)",
        editableBlock("Success criteria", "msxCriteria", plan.successCriteria.join("\n"), (v) => update({ successCriteria: lines(v) }), 6),
      ),
      card(
        "Weekly actions (editable, one per line)",
        editableBlock("Weekly actions", "msxWeeks2", plan.weeklyActions.join("\n"), (v) => update({ weeklyActions: lines(v) }), 8),
      ),
    ),
    card(
      "Paired formative checks, supports & scaffold-fading rule",
      plan.formative.map((f) =>
        h(
          "div",
          { class: "msx-diag-pair", style: "margin-bottom:12px" },
          h("div", { class: "msx-diag-pane is-visual" }, h("p", { class: "msx-diag-kicker" }, `${f.title} · Visual task`), h("p", {}, f.visual.prompt)),
          h("div", { class: "msx-diag-pane is-written" }, h("p", { class: "msx-diag-kicker" }, `${f.title} · Written task`), h("p", {}, f.written.prompt)),
        ),
      ),
      h("h4", {}, "Scaffolds & feedback routine"),
      h("ul", { class: "msx-tight" }, plan.supports.map((sItem) => h("li", {}, sItem))),
      h("ul", { class: "msx-tight" }, plan.feedbackLoop.map((sItem) => h("li", {}, sItem))),
      h("h4", {}, "When to fade supports"),
      h("ul", { class: "msx-tight" }, plan.fadeCriteria.map((f) => h("li", {}, f.fade))),
      h("p", { class: `msx-note is-${fade.status === "fade" ? "ok" : "info"}` }, `Current fading status: ${fade.text}`),
      h("p", { class: "msx-hint" }, "Classroom scaffolds are instructional supports, never state-test accommodations. Official accommodations come solely from an approved IEP, 504 or EL plan."),
    ),
    card(
      "Independent transfer & progress monitoring",
      h("p", {}, h("strong", {}, "Transfer prompt: "), plan.transfer.task),
      h("ul", { class: "msx-tight" }, plan.transfer.criteria.map((c) => h("li", {}, c))),
      h("ul", { class: "msx-tight" }, plan.monitoring.measure.map((m) => h("li", {}, m))),
      h("p", { class: "msx-hint" }, `${plan.monitoring.cadence} ${plan.monitoring.note}`),
    ),
    plan.resources.length
      ? card(
          "Connected Language Page activities",
          h(
            "ul",
            {},
            plan.resources.map((res) => h("li", {}, h("a", { href: res.url }, res.title), h("span", { class: "msx-hint" }, ` — ${res.why}`))),
          ),
        )
      : null,
    card(
      "Bilingual family summaries (teacher-reviewed before sharing)",
      h(
        "div",
        { class: "msx-grid-2" },
        h(
          "div",
          {},
          h("h4", {}, familyEN.title),
          h("ul", { class: "msx-tight" }, familyEN.lines.map((l) => h("li", {}, l))),
          note(familyEN.note, "warn"),
        ),
        h(
          "div",
          { lang: "es" },
          h("h4", {}, familyES.title),
          h("ul", { class: "msx-tight" }, familyES.lines.map((l) => h("li", {}, l))),
          note(familyES.note, "warn"),
        ),
      ),
    ),
    card("Limitations & teacher notes", editableBlock("Teacher note for this cycle", "msxPlanNote", plan.note || "", (v) => update({ note: v }), 3), h("ul", { class: "msx-tight" }, plan.limitations.map((l) => h("li", {}, l))), h("p", { class: "msx-hint" }, OFFICIAL_NOTE)),
  );
}

const slug = (sStr) =>
  String(sStr || "student")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function planCSV(plan) {
  const rows = [
    ["Plan", plan.studentName, plan.subjectLabel, `${plan.weeks} weeks from ${plan.startDate}`],
    ["Evidence", plan.evidence.wida, plan.evidence.academic, plan.evidence.completeness],
    ...plan.priorities.map((p) => ["Priority", p.label, p.className, p.why]),
    ...plan.standards.map((sItem) => ["Standard", sItem.academic, sItem.wida, ""]),
    ...plan.objectives.flatMap((o) => [["Objective", o.content, o.language, ""]]),
    ...plan.successCriteria.map((c) => ["Success criterion", c, "", ""]),
    ...plan.weeklyActions.map((a) => ["Weekly action", a, "", ""]),
    ...plan.monitoring.measure.map((m) => ["Monitoring", m, "", ""]),
    ["Limitation", OFFICIAL_NOTE, "", ""],
  ];
  return toCSV(["Section", "Text", "Text 2", "Text 3"], rows);
}

function familyHTML(summary) {
  return `<!doctype html><html lang="${summary.lang}"><head><meta charset="utf-8"><title>${escapeText(summary.title)}</title>
<style>body{font:17px/1.6 system-ui,sans-serif;color:#24323f;padding:28px;max-width:680px}h1{font-size:23px;color:#17324d}li{margin:10px 0}.note{margin-top:22px;padding:12px 14px;background:#f7f4ec;border-left:4px solid #f2c15b;font-size:14px}</style></head>
<body><h1>${escapeText(summary.title)}</h1><ul>${summary.lines.map((l) => `<li>${escapeText(l)}</li>`).join("")}</ul>
<p class="note">${escapeText(summary.note)} ${escapeText(OFFICIAL_NOTE)}</p></body></html>`;
}

const escapeText = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// ---------------------------------------------------------------------------------------------------------
// Flexible Groups
// ---------------------------------------------------------------------------------------------------------

function groupsView() {
  const build = () => {
    const bundles = Object.fromEntries(ws.students.map((st) => [st.id, bundleFor(st.id)]));
    ws.groupDraft = recommendGroups({ students: ws.students, bundles, subject: ws.subject });
    render();
  };
  if (!ws.groupDraft || ws.groupDraft.subject !== ws.subject) {
    const bundles = Object.fromEntries(ws.students.map((st) => [st.id, bundleFor(st.id)]));
    ws.groupDraft = recommendGroups({ students: ws.students, bundles, subject: ws.subject });
  }
  const g = ws.groupDraft;
  const sampleGrade = bundleFor(ws.students[0]?.id)?.grade ?? 6;
  return section(
    "msx-groups",
    `Flexible Small Groups — ${SUBJECTS[ws.subject].label}`,
    g.rule,
    h(
      "div",
      { class: "msx-actions no-print" },
      button("Reset to rule groups", build, { kind: "btn-secondary" }),
      button("Print all group plans", () => printHTML(groupsHTML(g)), { kind: "btn-primary" }),
    ),
    note(g.caveat, "warn"),
    h(
      "div",
      { class: "msx-grid-2" },
      g.groups.map((group) => {
        const demand = group.demandId ? demandById(group.demandId) : null;
        const std = demand ? standardsFor(demand, { subject: ws.subject, grade: sampleGrade }) : null;
        return card(
          group.name,
          std?.codes?.length ? h("div", { style: "margin-bottom:8px" }, codeList(std.codes, "teal")) : null,
          h("p", {}, group.rationale),
          h("h4", {}, `Students (${group.members.length})`),
          h(
            "ul",
            { class: "msx-vocab-chips" },
            group.members.map((m) => h("li", {}, `${m.name}${m.level != null ? ` · ${m.level.toFixed(1)}` : ""}`)),
          ),
          h("h4", {}, "Instructional routine"),
          h("ol", { class: "msx-tight" }, group.activities.map((a) => h("li", {}, a))),
          h("p", { class: "msx-hint" }, h("strong", {}, "Formative check: "), group.formative),
          h("p", { class: "msx-hint" }, h("strong", {}, "Regroup when: "), group.regroupWhen),
          h(
            "div",
            { class: "msx-actions no-print" },
            button("Open group cycle plan", () => {
              const gp = buildGroupPlan({ group, students: ws.students, weeks: ws.weeks, subject: ws.subject });
              const k = `group:${group.id}|${ws.subject}`;
              ws.activePlanKey = k;
              setPlan(gp, k);
              go("plan");
            }, { kind: "btn-secondary" }),
          ),
          h(
            "div",
            { class: "no-print msx-field-wrap", style: "margin-top:10px" },
            h("label", { class: "msx-field", for: `move-${group.id}` }, h("span", { class: "msx-field-label" }, "Move a student into this group")),
            select(
              [
                { value: "", label: "Choose a student" },
                ...ws.students
                  .filter((st) => !group.members.some((m) => m.studentId === st.id))
                  .map((st) => ({ value: st.id, label: st.name })),
              ],
              {
                id: `move-${group.id}`,
                value: "",
                onChange: (v) => {
                  if (!v) return;
                  for (const other of g.groups) {
                    other.members = other.members.filter((m) => m.studentId !== v);
                  }
                  const member = {
                    studentId: v,
                    name: ws.students.find((sItem) => sItem.id === v)?.name,
                    level: bundleFor(v)?.wida?.overall ?? null,
                  };
                  group.members.push(member);
                  render();
                  ws.announce(`${member.name} moved into ${group.name}.`);
                },
              },
            ),
          ),
        );
      }),
    ),
  );
}

function groupsHTML(g) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Group plans</title>
<style>body{font:16px/1.55 system-ui,sans-serif;color:#24323f;padding:26px}h1{color:#17324d;font-size:22px}h2{color:#17324d;font-size:18px;margin-top:24px}li{margin:4px 0}.small{color:#4a5a68;font-size:13px}</style></head>
<body><h1>Group plans — ${escapeText(SUBJECTS[g.subject].label)}</h1><p class="small">${escapeText(g.rule)} ${escapeText(g.caveat)}</p>
${g.groups.map((group) => `<section><h2>${escapeText(group.name)}</h2><p>${escapeText(group.rationale)}</p><ul>${group.members.map((m) => `<li>${escapeText(m.name)}</li>`).join("")}</ul><p><strong>Activities:</strong></p><ol>${group.activities.map((a) => `<li>${escapeText(a)}</li>`).join("")}</ol><p><strong>Formative:</strong> ${escapeText(group.formative)}</p><p class="small">Regroup when: ${escapeText(group.regroupWhen)}</p></section>`).join("")}
<p class="small">${escapeText(OFFICIAL_NOTE)}</p></body></html>`;
}

// ---------------------------------------------------------------------------------------------------------
// Progress Monitoring & Conditional Scenario Explorer
// ---------------------------------------------------------------------------------------------------------

function progressView() {
  const r = currentReadiness();
  const student = currentStudent() || ws.students[0];
  if (!student || !r) return note("Choose a student in the Workspace.", "warn");
  const targetId = student.id;
  const obs = observationsFor(targetId);
  const summary = progressSummary(obs);
  const traj = trajectory({ wida: r.wida, observations: obs });
  const attempts = attemptSummary(obs);
  const plan = ws.plans[planKey(targetId, ws.subject)] || null;
  const fade = plan ? fadeAdvice(plan, obs) : null;
  return h(
    "div",
    { class: "msx-stack" },
    section("msx-progress", `Progress & Scenarios — ${student.name}`, summary.statement),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Record classroom observation",
        h(
          "form",
          {
            class: "msx-form",
            on: {
              submit: (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const res = validateObservation({
                  studentId: targetId,
                  subject: ws.subject,
                  demandId: fd.get("demand") || null,
                  kind: fd.get("kind"),
                  score: fd.get("score") ? Number(fd.get("score")) : null,
                  date: fd.get("date") || undefined,
                  note: fd.get("note"),
                });
                if (!res.ok) {
                  ws.announce(res.problems.join(" "));
                  return;
                }
                ws.observations = addObservation(ws.observations, res.record);
                saveObservations(ws.mode, ws.observations);
                ws.bundles.clear();
                render();
                ws.announce("Observation saved on this device.");
              },
            },
          },
          field(
            "Kind of evidence",
            h("select", { name: "kind", class: "msx-select", id: "msxObsKind" }, OBSERVATION_KINDS.map((k) => h("option", { value: k.id }, k.label))),
            { hint: "Only an unaided independent transfer attempt counts toward fading scaffolds." },
          ),
          field(
            "MSTAR demand",
            h(
              "select",
              { name: "demand", class: "msx-select", id: "msxObsDemand" },
              [{ value: "", label: "General subject task" }, ...demandsFor(ws.subject, r.grade).map((d) => ({ value: d.id, label: d.label }))].map((o) =>
                h("option", { value: o.value }, o.label),
              ),
            ),
            {},
          ),
          field(
            "Rubric check",
            h(
              "select",
              { name: "score", class: "msx-select", id: "msxObsScore" },
              [{ value: "", label: "No numeric rubric score" }, ...SCORES.map((sItem) => ({ value: sItem.value, label: `${sItem.value} — ${sItem.label}` }))].map((o) =>
                h("option", { value: o.value }, o.label),
              ),
            ),
            {},
          ),
          field("Date", h("input", { name: "date", id: "msxObsDate", type: "date", class: "msx-input", value: new Date().toISOString().slice(0, 10) }), {}),
          field("What did the student show?", h("textarea", { name: "note", id: "msxObsNote", class: "msx-textarea", rows: 3, maxlength: 400 }), {
            hint: "Record observable language and content moves only; never include other students' names.",
          }),
          button("Save observation", null, { kind: "btn-primary", submit: true }),
        ),
      ),
      card(
        "Scored attempts & longitudinal trajectory",
        h("h4", {}, "Attempts by demand"),
        attempts.length
          ? h("ul", {}, attempts.map((a) => h("li", {}, `${a.key}: ${a.first}/3 then ${a.last}/3 (${a.n} record${a.n === 1 ? "" : "s"}). ${a.note}`)))
          : h("p", {}, "No scored classroom attempts recorded yet."),
        fade ? h("p", { class: "msx-note is-info" }, `Scaffold fading advice: ${fade.text}`) : null,
        h("h4", {}, "Comparable WIDA reports"),
        traj.observed.length
          ? h("ul", {}, traj.observed.map((o) => h("li", {}, `${o.key}: ${o.fromYear} to ${o.toYear}, ${o.change > 0 ? "+" : ""}${o.change.toFixed(1)}. ${o.note}`)))
          : h("p", { class: "msx-hint" }, "No two comparable WIDA editions on file. Scores from before and after the 2025-26 ACCESS scale reset are never connected."),
        h("h4", {}, "Classroom evidence log"),
        traj.events.length
          ? h("ol", { class: "msx-timeline" }, traj.events.map((ev) => h("li", {}, h("strong", {}, ev.date), ` · ${ev.label}`, ev.text ? ` — ${ev.text}` : "")))
          : h("p", { class: "msx-hint" }, "No classroom observations logged yet."),
        details("What counts as student growth vs evidence updates", h("ul", {}, traj.separation.map((sItem) => h("li", {}, sItem)))),
      ),
    ),
    card(`Conditional What-If Scenario Explorer — ${SUBJECTS[ws.subject].label}`, scenarioControls(r), note(DISCLAIMER, "warn")),
  );
}

function scenarioControls(r) {
  const base = r.wida.levels || {};
  const state = ws.scenario || { ...base };
  const on = (d, v) => {
    ws.scenario = { ...state, [d]: Number(v) };
    render();
  };
  const result = runScenario(r, ws.scenario || {});
  const leverage = scenarioLeverage(r);
  return h(
    "div",
    { class: "msx-stack-tight" },
    h("p", {}, "Slide any reported WIDA domain level to test which MSTAR demands in this subject would move into profile if new language growth were demonstrated."),
    h(
      "div",
      { class: "msx-grid-2" },
      h(
        "div",
        {},
        ["Listening", "Speaking", "Reading", "Writing"].map((d) =>
          base[d] == null
            ? null
            : h(
                "div",
                { class: "msx-slider" },
                h(
                  "label",
                  { for: `sc-${d}` },
                  `${d}: `,
                  h("strong", {}, `${(state[d] ?? base[d]).toFixed(1)}`),
                  state[d] != null && state[d] !== base[d] ? h("span", { class: "msx-hint" }, ` (reported ${base[d].toFixed(1)})`) : null,
                ),
                h("input", {
                  id: `sc-${d}`,
                  type: "range",
                  min: "1",
                  max: "6",
                  step: "0.1",
                  value: state[d] ?? base[d],
                  on: { input: (e) => on(d, e.target.value) },
                }),
              ),
        ),
        ws.scenario
          ? button("Reset sliders to reported WIDA scores", () => {
              ws.scenario = null;
              render();
            }, { kind: "btn-quiet" })
          : null,
        h("p", { class: "msx-note" }, result.summary),
        h("p", { class: "msx-hint" }, `Content vs language under scenario: ${result.differentiation.label}. ${result.differentiation.text}`),
        h("p", { class: "msx-hint" }, result.forecast.reason),
      ),
      scenarioComparison({ readiness: r, hypotheticalLevels: state }),
    ),
    leverage.length ? details("Highest-leverage domain shifts", h("ul", {}, leverage.map((l) => h("li", {}, l.text)))) : null,
  );
}

// ---------------------------------------------------------------------------------------------------------
// Evidence & CSV Import
// ---------------------------------------------------------------------------------------------------------

function evidenceView() {
  const student = currentStudent() || ws.students[0];
  const r = currentReadiness();
  const targetId = student?.id;
  const b = bundleFor(targetId);
  const mine = ws.academic.filter((a) => a.studentId === targetId);
  return h(
    "div",
    { class: "msx-stack" },
    section(
      "msx-evidence",
      `Evidence Store — ${student?.name || "Class"}`,
      "WIDA results flow automatically from the Teacher Hub. Prior MCAP, district benchmark, MAP or i-Ready records entered here stay in local browser storage.",
      b
        ? card(
            "Highest-value missing evidence",
            b.gaps.length
              ? h(
                  "ul",
                  {},
                  b.gaps.map((g) => h("li", {}, h("strong", {}, g.what), ` — ${g.why} `, h("span", { class: "msx-hint" }, `(${g.how}; ${g.effort})`))),
                )
              : h("p", {}, "No missing evidence flags for this student."),
            button("Print evidence-gap checklist", () =>
              printHTML(gapReportHTML({ studentName: student?.name || "Student", gaps: b.gaps, synthetic: ws.mode === "demo" })),
            { kind: "btn-secondary" }),
          )
        : null,
    ),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Add one academic result",
        h(
          "form",
          {
            class: "msx-form",
            on: {
              submit: (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const level = fd.get("level") ? Number(fd.get("level")) : null;
                const score = fd.get("score") ? Number(fd.get("score")) : null;
                const percent = fd.get("percent") ? Number(fd.get("percent")) : null;
                const problems = [];
                if (level != null && !(level >= 1 && level <= 6)) problems.push("Level must be 1 to 6.");
                if (percent != null && !(percent >= 0 && percent <= 100)) problems.push("Percent must be 0 to 100.");
                if (level == null && score == null && percent == null) problems.push("Enter a level, a score or a percent.");
                if (String(fd.get("note") || "").startsWith("=")) problems.push("Notes starting with = are refused.");
                if (String(fd.get("year") || "") && !/^\d{4}-\d{2}$/.test(String(fd.get("year"))))
                  problems.push("School year must look like 2025-26.");
                if (problems.length) {
                  ws.announce(problems.join(" "));
                  return;
                }
                ws.academic = [
                  ...ws.academic,
                  {
                    id: `ac-${Date.now().toString(36)}`,
                    studentId: targetId,
                    subject: fd.get("subject"),
                    kind: fd.get("kind"),
                    year: String(fd.get("year") || ""),
                    grade: String(fd.get("grade") || "") || null,
                    level,
                    score,
                    percent,
                    date: String(fd.get("date") || ""),
                    note: String(fd.get("note") || "").slice(0, 200),
                    source: "manual",
                    verified: Boolean(fd.get("verified")),
                  },
                ];
                saveAcademic(ws.mode, ws.academic);
                ws.bundles.clear();
                render();
                ws.announce("Academic evidence saved on this device.");
              },
            },
          },
          field("Subject", h("select", { name: "subject", id: "acSubject", class: "msx-select" }, SUBJECT_IDS.map((sId) => h("option", { value: sId, selected: sId === ws.subject }, SUBJECTS[sId].label))), {}),
          field("Assessment", h("select", { name: "kind", id: "acKind", class: "msx-select" }, ACADEMIC_KINDS.map((k) => h("option", { value: k.id }, k.label))), {}),
          field("School year", h("input", { name: "year", id: "acYear", class: "msx-input", value: ws.year, inputmode: "numeric" }), {}),
          field("Grade", h("input", { name: "grade", id: "acGrade", class: "msx-input", value: r?.grade ?? "", inputmode: "numeric" }), {}),
          field("Performance level", h("input", { name: "level", id: "acLevel", class: "msx-input", inputmode: "decimal" }), {
            hint: "MCAP: 1 to 4. MSTAR: leave blank until MSDE publishes performance levels.",
          }),
          field("Scale score", h("input", { name: "score", id: "acScore", class: "msx-input", inputmode: "numeric" }), {}),
          field("Percent correct", h("input", { name: "percent", id: "acPercent", class: "msx-input", inputmode: "numeric" }), {}),
          field("Administration date", h("input", { name: "date", id: "acDate", type: "date", class: "msx-input" }), {}),
          field("Note", h("input", { name: "note", id: "acNote", class: "msx-input", maxlength: 200 }), {}),
          h("label", { class: "msx-check" }, h("input", { type: "checkbox", name: "verified" }), " Verified against official score report"),
          button("Save result", null, { kind: "btn-primary", submit: true }),
        ),
      ),
      card(
        "Batch import spreadsheet (CSV with rollback)",
        h("p", { class: "msx-hint" }, "Paste a district CSV export. Every row is validated against your roster and checked for formula injection before commit, with one-click undo."),
        h("div", { class: "msx-actions" }, button("Download CSV template", () => download("mstar-evidence-template.csv", TEMPLATE_CSV, "text/csv"), { kind: "btn-secondary" })),
        h(
          "div",
          { class: "msx-field-wrap" },
          h("label", { class: "msx-field", for: "msxCsv" }, h("span", { class: "msx-field-label" }, "CSV rows")),
          h("textarea", { id: "msxCsv", class: "msx-textarea", rows: 6, placeholder: TEMPLATE_HEADERS.join(",") }),
        ),
        button("Preview & validate CSV", () => {
          const text = document.getElementById("msxCsv").value;
          if (!text.trim()) {
            ws.announce("Paste CSV text first.");
            return;
          }
          ws.importState = buildPreview({ text, students: ws.students, existing: ws.academic, schoolYear: ws.year });
          render();
        }, { kind: "btn-primary" }),
        ws.importState ? importPreview() : null,
      ),
    ),
    card(
      `Academic records on file for ${student?.name || "student"}`,
      dataTable(
        "Saved academic results",
        ["Assessment", "Subject", "Year", "Verification", "Origin", "Action"],
        mine.map((a) => [
          `${a.kind}${a.level != null ? ` · Level ${a.level}` : ""}${a.score != null ? ` · ${a.score}` : ""}${a.percent != null ? ` · ${a.percent}%` : ""}`,
          SUBJECTS[a.subject]?.label || a.subject,
          a.year || "—",
          a.verified ? "Verified" : "Unverified",
          a.source === "import" ? "CSV import" : a.source === "demo" ? "Demonstration" : "Manual",
          button("Remove", () => {
            ws.academic = ws.academic.filter((x) => x.id !== a.id);
            saveAcademic(ws.mode, ws.academic);
            ws.bundles.clear();
            render();
            ws.announce("Result removed.");
          }, { kind: "btn-quiet", ariaLabel: `Remove ${a.kind} ${a.year}` }),
        ]),
      ),
      ws.mode === "demo" ? note("Demonstration records are fictional and separate from your real roster.", "warn") : null,
    ),
  );
}

function importPreview() {
  const p = ws.importState;
  if (p.empty) return note("That text had no rows.", "warn");
  const mapping = p.mapping || {};
  const unmapped = Object.keys(mapping).length;
  return h(
    "div",
    { class: "msx-import-preview" },
    h("p", {}, `${p.total} row${p.total === 1 ? "" : "s"}: ${p.accepted.length} ready, ${p.duplicates.length} duplicate, ${p.rejected.length} refused. ${unmapped} of 10 columns recognised.`),
    p.accepted.length
      ? dataTable(
          "Rows ready to import",
          ["Student", "Subject", "Assessment", "Year", "Value"],
          p.accepted.map((a) => [
            ws.students.find((sItem) => sItem.id === a.studentId)?.name || "Unknown",
            SUBJECTS[a.subject]?.label || a.subject,
            a.kind,
            a.year,
            a.level != null ? `level ${a.level}` : a.percent != null ? `${a.percent}%` : String(a.score ?? "—"),
          ]),
        )
      : null,
    p.rejected.length ? details("Refused rows", h("ul", {}, p.rejected.map((r) => h("li", {}, `Line ${r.line}: ${r.problems.join(" ")}`)))) : null,
    p.duplicates.length ? details("Duplicates skipped", h("ul", {}, p.duplicates.map((d) => h("li", {}, `Line ${d.line}: already on file.`)))) : null,
    h(
      "div",
      { class: "msx-actions" },
      button(`Import ${p.accepted.length} record${p.accepted.length === 1 ? "" : "s"}`, () => {
        const { list, undo, summary } = commitImport(ws.academic, p);
        ws.academic = list;
        saveAcademic(ws.mode, ws.academic);
        ws.importState = { ...p, undo, committed: true, summary };
        ws.bundles.clear();
        render();
        ws.announce(summary);
      }, { kind: "btn-primary", disabled: !p.accepted.length }),
      p.undo
        ? button("Undo this import", () => {
            const before = undoImport(ws.importState.undo);
            if (!before) return;
            ws.academic = before;
            saveAcademic(ws.mode, ws.academic);
            ws.importState = null;
            ws.bundles.clear();
            render();
            ws.announce("Import undone.");
          }, { kind: "btn-secondary" })
        : null,
    ),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Methods, Statistical Governance & Verified Source Registry
// ---------------------------------------------------------------------------------------------------------

function methodsView() {
  const gate = activationGate("ordinal-logistic", null);
  const problems = registryProblems(SOURCE_REGISTRY);
  return h(
    "div",
    { class: "msx-stack" },
    section(
      "msx-methods",
      "Methods, Psychometric Governance & Primary Sources",
      "How this lab connects WIDA proficiency profiles to published MSDE MSTAR blueprints today, and the exact validation gate required before any numerical forecast can ever open.",
    ),
    card(
      "3-Tier Capability Ladder",
      capabilityLadderVisual({ ladder: LADDER }),
      dataTable(
        "Capability governance summary",
        ["Level", "Capability", "Status", "Output", "Activation requirement"],
        LADDER.map((l) => [l.level, l.label, pill(l.status, l.status === "available" ? "active" : "quiet"), l.produces, l.gate]),
      ),
    ),
    card(
      "Evaluated Statistical Models & Activation Gate",
      dataTable(
        "Model registry",
        ["Model", "Family", "Status", "Implemented", "Training data", "Primary constraint"],
        MODEL_REGISTRY.map((m) => [m.label, m.family, m.status, m.built ? "Yes" : "No", m.trainedOn, m.limitations[0]]),
      ),
      details(
        "Hard acceptance thresholds before any probability or score band can activate",
        h(
          "ul",
          {},
          Object.entries(ACCEPTANCE).map(([k, v]) => h("li", {}, codePill(k, "navy"), ` ${Array.isArray(v) ? v.join(" to ") : v}`)),
        ),
        h("p", { class: "msx-note is-warn" }, `Live gate audit today: ${gate.problems.join(" ")}`),
      ),
    ),
    card(
      "Implemented & Unit-Tested Verification Suite",
      h(
        "ul",
        { class: "msx-tight" },
        h("li", {}, "Proper scoring & ordinal accuracy metrics: MAE, RMSE, Brier score, clipped log loss, ranked probability score (RPS), quadratic weighted kappa."),
        h("li", {}, "Calibration & uncertainty quantification: expected calibration error (ECE) across reliability bins, empirical interval coverage & width, split-conformal quantile and bounded prediction intervals."),
        h("li", {}, "2025-26 WIDA ACCESS scale-reset guard: prevents joining pre-reset and post-reset proficiency scales into false growth lines."),
        h("li", {}, "Blueprint balance & provenance checks across all read MSDE MSTAR Grades 3-8 Math, Grades 3-8 & 10 ELA/L, and MCAP High-School Math blueprints."),
      ),
      h(
        "div",
        { class: "msx-actions no-print" },
        button("Print full methodology & model cards", () =>
          printHTML(methodologyHTML({ ladder: LADDER, models: MODEL_REGISTRY, acceptance: ACCEPTANCE, sources: SOURCE_REGISTRY })),
        { kind: "btn-secondary" }),
      ),
    ),
    card(
      `Primary Source Registry (${SOURCE_REGISTRY.length} verified entries)`,
      problems.length ? note(`Registry audit issues: ${problems.join("; ")}`, "warn") : h("p", { class: "msx-hint" }, "Registry audit: 0 missing fields, 0 unverified read dates, 0 broken HTTPS provenance entries."),
      dataTable(
        "MSDE, WIDA & psychometric sources",
        ["Document", "Publisher", "Status", "Applies to", "Stated limitations"],
        SOURCE_REGISTRY.map((sItem) => [
          sItem.url ? h("a", { href: sItem.url, target: "_blank", rel: "noopener noreferrer" }, sItem.title) : sItem.title,
          sItem.publisher,
          pill(sItem.status === "read" ? `Read ${sItem.readOn}` : "Cited", sItem.status === "read" ? "active" : "quiet"),
          sItem.appliesTo.join("; "),
          sItem.limitations,
        ]),
      ),
    ),
  );
}

load();
