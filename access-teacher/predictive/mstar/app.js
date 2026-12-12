// MSTAR Predictions & Planning Lab — workspace controller.
//
// One page, six panels plus a methodology panel, driven by the pure modules beside it. The controller does three
// things: it assembles evidence from the Teacher Hub's own WIDA stores, it renders the readiness/planning views,
// and it persists only what the teacher edits (academic evidence, plans, observations) on this device.
//
// The lab never requests a probability. Where a validated model would produce one, the interface shows the gate
// and what is still missing, because no MSTAR outcome data exist yet (first administration: spring 2027).
import { clear, h } from "../dom.js";
import { loadRealStudents, read, write } from "../store.js";
import { demoAcademic, demoStudents, DEMO_BANNER, DEMO_YEAR } from "./demo.js";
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
import { DEMANDS, demandsFor } from "./demands.js";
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
import { buildClassPlan, buildGroupPlan, buildPlan, CYCLE_WEEKS } from "./plan.js";
import { addObservation, fadeAdvice, OBSERVATION_KINDS, progressSummary, SCORES, validateObservation } from "./progress.js";
import { applicableAssessments, byId, HS_COURSE_OPTIONS, isHighSchool, scoringGaps, SUBJECTS, transitionNote } from "./registry.js";
import { resourcesFor } from "./resources.js";
import { attemptSummary, DISCLAIMER, runScenario, scenarioLeverage, trajectory } from "./scenario.js";
import { SOURCE_REGISTRY, registryProblems } from "./sources.js";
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

const YEARS = ["2026-27", "2027-28", "2025-26"];
const SUBJECT_IDS = ["math", "ela", "science", "social"];
const MODE_KEY = "accessTeacher:v1:mstar:mode";
const TABS = [
  { id: "workspace", label: "Workspace" },
  { id: "subject", label: "Subject detail" },
  { id: "plan", label: "Plan" },
  { id: "groups", label: "Groups" },
  { id: "progress", label: "Progress" },
  { id: "evidence", label: "Evidence" },
  { id: "methods", label: "Methods" },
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
  const b = bundleFor(ws.studentId);
  return b ? b.readinessBySubject[ws.subject] : null;
};
const planKey = (studentId, subject) => `${studentId || "class"}|${subject}`;
const currentPlan = () => ws.plans[planKey(ws.studentId, ws.subject)] || null;
const setPlan = (plan) => {
  ws.plans[planKey(ws.studentId, ws.subject)] = plan;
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
  if (!ws.students.some((s) => s.id === ws.studentId)) ws.studentId = ws.students[0]?.id ?? null;
  render();
}

function render() {
  const panel = renderPanel();
  clear(root).append(topbar(), yearbar(), tabnav(), h("main", { id: "msxMain" }, panel));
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
    { class: "msx-topbar" },
    h("div", { class: "msx-modes", role: "group", "aria-label": "Which class" }, modeBtn("real", "My class"), modeBtn("demo", "Demonstration class")),
    h("p", { class: "msx-privacy" }, "Everything stays in this browser. Nothing is uploaded."),
  );
}

function yearbar() {
  return h(
    "div",
    { class: "msx-yearbar" },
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
    h("p", { class: "msx-hint" }, "Which state assessments apply depends on the year. MSTAR begins in 2026-27 for grades 3-8."),
  );
}

function tabnav() {
  return h(
    "nav",
    { class: "msx-tabs", "aria-label": "Lab sections" },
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
                const to = { ArrowRight: (i + 1) % TABS.length, ArrowLeft: (i - 1 + TABS.length) % TABS.length, Home: 0, End: TABS.length - 1 }[e.key];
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
    return h(
      "div",
      { class: "msx-banner is-demo", role: "note" },
      h("strong", {}, "Fictional demonstration. "),
      DEMO_BANNER,
    );
  return h(
    "div",
    { class: "msx-banner", role: "note" },
    h("strong", {}, `${ws.students.length} student${ws.students.length === 1 ? "" : "s"} from your Teacher Hub roster. `),
    "WIDA results are the ones already saved in the Data Studio. Academic evidence you add here stays on this device.",
  );
}

function emptyClass() {
  return section(
    "msx-empty",
    "Bring your class in first",
    "This lab reads the roster and WIDA results that the Teacher Hub already holds. There is nothing to upload twice.",
    h(
      "div",
      { class: "msx-actions" },
      h("a", { class: "btn msx-btn btn-primary", href: "/access-teacher/predictive/" }, "Open the WIDA Data Studio"),
      button("Explore the demonstration class", () => setMode("demo"), { kind: "btn-secondary" }),
    ),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Workspace
// ---------------------------------------------------------------------------------------------------------

function studentSelect() {
  const opts = [...ws.students.map((s) => ({ value: s.id, label: s.name })), { value: CLASS, label: "Whole class" }];
  return     select(opts, {
    id: "msxStudent",
    value: ws.studentId === CLASS || ws.students.some((s) => s.id === ws.studentId) ? ws.studentId : ws.students[0]?.id,
    label: "Class or student",
    onChange: (v) => {
      ws.studentId = v === CLASS ? CLASS : v;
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
    isClass ? "Whole class" : "Workspace",
    "Three steps: choose a class or student, review the subject forecasts and priorities, then generate or update a plan.",
    h(
      "div",
      { class: "msx-selectors" },
      studentSelect(),
      select(
        SUBJECT_IDS.map((id) => ({ value: id, label: SUBJECTS[id].label })),
        { id: "msxSubject", value: ws.subject, label: "Subject", onChange: (v) => ((ws.subject = v), (ws.scenario = null), render()) },
      ),
      select(
        CYCLE_WEEKS.map((w) => ({ value: w, label: `${w} weeks` })),
        { id: "msxWeeks", value: ws.weeks, label: "Plan cycle", onChange: (v) => ((ws.weeks = Number(v)), render()) },
      ),
      courseSelect(r),
    ),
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
      ws.bundles.clear();
      render();
    },
  });
}

function studentWorkspace(bundle, r) {
  if (!bundle || !r) return note("Choose a student.", "warn");
  const observations = observationsFor(ws.studentId);
  const completeness = r.completeness;
  return h(
    "div",
    { class: "msx-stack" },
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Evidence readiness",
        h("p", { class: `msx-readiness is-${completeness.label.toLowerCase().replace(/\s+/g, "-")}` }, completeness.label),
        h("p", {}, `${completeness.have} of ${completeness.total} evidence points on file.`),
        completeness.missing.length
          ? h("ul", { class: "msx-tight" }, completeness.missing.map((m) => h("li", {}, m.label)))
          : h("p", {}, "Every evidence point this lab checks is on file."),
        button("See what to collect next", () => go("evidence"), { kind: "btn-quiet" }),
      ),
      card(
        "WIDA profile",
        r.wida.hasData
          ? h(
              "div",
              {},
              domainProfileBars(r.wida.levels),
              h(
                "p",
                { class: "msx-hint" },
                `${r.wida.record.assessmentType.replace("_", " ")} ${r.wida.academicYear} · Overall ${r.wida.overall?.toFixed(1) ?? "—"} (${r.band.label}) · grade ${r.wida.grade ?? "not recorded"} · ${r.wida.verified ? "checked against the report" : "not yet checked"}.`,
              ),
            )
          : h("p", {}, "No WIDA result on file. Add one in the Data Studio; this lab reads it automatically."),
      ),
    ),
    subjectCards(bundle),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Demonstrated strengths",
        r.strengths.length
          ? h("ul", {}, r.strengths.map((s) => h("li", {}, s.text)))
          : h("p", {}, "No domain is at 3.5 or above yet, so the plan starts from the demand the student can already partly do."),
      ),
      card(
        "Instructional priorities",
        r.priorities.length
          ? h("ul", { class: "msx-priorities" }, r.priorities.map((p) => h("li", {}, h("strong", {}, p.demand.label), h("span", { class: "msx-hint" }, ` — ${p.basis}`))))
          : h("p", {}, "No demand sits above the student's WIDA profile in this subject. Keep grade-level work and check transfer."),
      ),
    ),
    card(
      "Content or language?",
      h("p", {}, h("strong", {}, r.differentiation.label)),
      h("p", {}, r.differentiation.text),
      r.academic
        ? h("p", { class: "msx-hint" }, `Academic evidence: ${r.academic.kind} ${r.academic.year} — ${r.standing.label}. ${r.standing.basis || ""}`)
        : h("p", { class: "msx-hint" }, "No academic result on file for this subject yet."),
    ),
    h(
      "div",
      { class: "msx-actions" },
      button(currentPlan() ? "Review and update the plan" : "Generate an instructional plan", () => {
        if (!currentPlan()) {
          const plan = buildPlan({
            student: currentStudent(),
            readiness: r,
            weeks: ws.weeks,
            subject: ws.subject,
            grade: r.grade,
            synthetic: ws.mode === "demo",
          });
          setPlan(plan);
          ws.announce("Plan created. Review it before you use it.");
        }
        go("plan");
      }, { kind: "btn-primary" }),
      button("Explore a scenario", () => go("progress"), { kind: "btn-secondary" }),
      observations.length ? note(`${observations.length} classroom observation${observations.length === 1 ? "" : "s"} recorded.`, "info") : null,
    ),
  );
}

function subjectCards(bundle) {
  return h(
    "div",
    { class: "msx-subject-grid" },
    SUBJECT_IDS.map((id) => {
      const r = bundle.readinessBySubject[id];
      const top = r.priorities[0];
      return h(
        "article",
        { class: `msx-card msx-subject${ws.subject === id ? " is-on" : ""}` },
        h("h3", {}, SUBJECTS[id].label),
        h(
          "p",
          { class: "msx-pill-row" },
          r.applicable?.status === "scheduled" ? pill(r.applicable.entry.short, "active") : pill(r.applicable?.status === "none" ? "Readiness only" : r.applicable?.status || "Readiness only", "quiet"),
        ),
        top ? h("p", {}, h("strong", {}, top.demand.label), h("span", { class: "msx-hint" }, " — first priority")) : h("p", {}, "No demand above profile."),
        h("p", { class: "msx-hint" }, r.standing.label),
        button("Open", () => ((ws.subject = id), (ws.editingPlan = null), go("subject")), { kind: "btn-quiet", ariaLabel: `Open ${SUBJECTS[id].label} detail` }),
      );
    }),
  );
}

function classWorkspace() {
  const dist = classDistribution(ws.students);
  const rows = ws.students.map((st) => {
    const b = bundleFor(st.id);
    return [st.name, b.wida.overall?.toFixed(1) ?? "—", b.readinessBySubject[ws.subject]?.priorities?.[0]?.demand?.label ?? "—", b.readinessBySubject[ws.subject]?.completeness?.label ?? "—"];
  });
  return h(
    "div",
    { class: "msx-stack" },
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Class distribution",
        dist.missing
          ? note(`${dist.missing} student${dist.missing === 1 ? " has" : "s have"} no WIDA result on file.`, "warn")
          : null,
        dist.groups.map((g) =>
          h(
            "div",
            {},
            h("h4", {}, `${g.academicYear} · ${g.levelVersion}`),
            h("ul", { class: "msx-tight" }, Object.entries(g.bands).map(([band, n]) => h("li", {}, `${band === "none" ? "No level" : band}: ${n}`))),
          ),
        ),
      ),
      card(
        "What to do next",
        h("p", {}, "Build a whole-class plan from the two demands the most students share, or build temporary groups."),
        h(
          "div",
          { class: "msx-actions" },
          button("Download class summary (CSV)", () => {
            const bundles = Object.fromEntries(ws.students.map((st) => [st.id, bundleFor(st.id)]));
            download(
              `mstar-class-summary-${ws.subject}-${ws.year}.csv`,
              toCSV(CLASS_SUMMARY_HEADERS, classSummaryRows(bundles, ws.students, ws.subject)),
              "text/csv",
            );
          }, { kind: "btn-quiet" }),
          button("Build a class plan", () => {
            const bundles = Object.fromEntries(ws.students.map((st) => [st.id, bundleFor(st.id)]));
            const plan = buildClassPlan({ students: ws.students, bundles, weeks: ws.weeks, subject: ws.subject });
            ws.plans[planKey(CLASS, ws.subject)] = plan;
            savePlans(ws.mode, ws.plans);
            ws.studentId = CLASS;
            go("plan");
          }, { kind: "btn-primary" }),
          button("Build groups", () => go("groups"), { kind: "btn-secondary" }),
        ),
      ),
    ),
    dataTable(`Class summary: ${SUBJECTS[ws.subject].label}`, ["Student", "WIDA overall", "First priority", "Evidence"], rows),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Subject detail
// ---------------------------------------------------------------------------------------------------------

function subjectView() {
  const r = currentReadiness();
  const student = currentStudent();
  const b = bundleFor(ws.studentId);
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
      h("h2", { tabindex: "-1" }, `${SUBJECTS[ws.subject].label} — ${student.name}`),
      h("p", { class: "msx-lead" }, `${transitionNote(ws.subject, r.grade ?? 7, ws.year)} ${r.applicable?.note || ""}`),
    ),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Applicable assessment",
        entry
          ? h("div", {}, h("p", {}, h("strong", {}, entry.label)), entry.blueprint ? h("p", { class: "msx-hint" }, blueprintWords(entry)) : h("p", { class: "msx-hint" }, "This lab has not entered this grade's blueprint percentages; see the MSDE blueprint for the test structure."), h("p", { class: "msx-hint" }, `Performance levels: ${entry.levels.known ? "reported as MCAP's four levels" : "not published yet"}.`))
          : h("p", {}, "No state assessment applies to this subject at this grade in this school year. The lab gives instructional readiness instead, and never invents a prediction."),
      ),
      card(
        "Forecast status",
        h("div", {}, availability.rows.map((row) => h("p", { class: "msx-ladder-row" }, h("strong", {}, `${row.level}. ${row.label}`), " ", pill(row.status, row.status === "available" ? "active" : "quiet"), h("span", { class: "msx-hint" }, ` ${row.reason}`)))),
        button("How the gate works", () => go("methods"), { kind: "btn-quiet" }),
      ),
    ),
    card(
      "Language demand map",
      h("p", { class: "msx-hint" }, "Each demand names what the test asks students to do with language, and the WIDA domain level this lab treats as the threshold for managing it with scaffolding. A threshold is a planning prompt, not a cut score."),
      dataTable(
        `Language demands: ${SUBJECTS[ws.subject].label}`,
        ["Demand", "Blueprint area", "Key Language Use", "Threshold", "This student"],
        r.demands.map((d) => [
          d.demand.label,
          d.demand.blueprint,
          d.demand.klu.join(", "),
          `${d.demand.needs.level.toFixed(1)} in ${d.demand.needs.domains.join(" and ")}`,
          h("span", { class: `msx-status is-${d.status}` }, d.status === "may-limit" ? "May limit" : d.status === "not-limiting" ? "Within profile" : "Unknown"),
        ]),
      ),
      h(
        "div",
        { class: "msx-stack" },
        r.demands.map((d) =>
          details(
            `${d.demand.label}: paired diagnostic task`,
            h("p", {}, d.basis),
            h("h4", {}, "Visual or representational version"),
            h("p", {}, d.demand.diagnostic.visual.prompt),
            h("ul", { class: "msx-tight" }, d.demand.diagnostic.visual.lookFors.map((x) => h("li", {}, x))),
            h("h4", {}, "Written version"),
            h("p", {}, d.demand.diagnostic.written.prompt),
            h("ul", { class: "msx-tight" }, d.demand.diagnostic.written.lookFors.map((x) => h("li", {}, x))),
            h("p", { class: "msx-note" }, d.demand.diagnostic.separates),
            h("p", { class: "msx-hint" }, `Scaffolds: ${d.demand.scaffolds.join("; ")}. Fade when: ${d.demand.fadeWhen}`),
          ),
        ),
      ),
    ),
    card(
      "Academic evidence",
      r.academic
        ? definitionList([
            ["Assessment", `${r.academic.kind} ${r.academic.year}`],
            ["Standing", r.standing.label],
            ["Score on file", [r.academic.level != null ? `Level ${r.academic.level}` : null, r.academic.score != null ? `Score ${r.academic.score}` : null, r.academic.percent != null ? `${r.academic.percent}%` : null].filter(Boolean).join(" · ") || "—"],
            ["Checked", r.academic.verified ? "Yes" : "Not yet"],
          ])
        : h("p", {}, "No academic result on file for this subject."),
      button("Add or import academic evidence", () => go("evidence"), { kind: "btn-secondary" }),
    ),
    card(
      "Resources",
      h(
        "ul",
        { class: "msx-resources" },
        resourcesFor({ subject: ws.subject, grade: r.grade, limit: 4 }).map((res) =>
          h("li", {}, h("a", { href: res.url }, res.title), h("p", { class: "msx-hint" }, res.why)),
        ),
      ),
      resourcesFor({ subject: ws.subject, grade: r.grade, demandId: r.priorities[0]?.demand?.id, limit: 1 }).length
        ? null
        : h("p", { class: "msx-hint" }, "No catalogued resource matches the first priority task exactly. The plan therefore builds an original activity from the demand catalogue."),
    ),
    gaps.length
      ? card("What this lab cannot tell you for this assessment", h("ul", {}, gaps.map((g) => h("li", {}, h("strong", {}, g.what), " — ", g.why))))
      : null,
    resultSection(r, availability),
  );
}

function blueprintWords(entry) {
  const b = entry.blueprint;
  if (!b) return "";
  if (entry.subject === "math")
    return `MSTAR form: Content ${b.content}%, Reasoning ${b.reasoning}%, Modeling ${b.modeling}%; ${b.points} points, ${b.minutes} minutes, ${b.items} items. Read from the ${b.version} MSDE blueprint.`;
  return `MSTAR form: Reading ${b.reading}%, Writing ${b.writing}%; ${b.points} points, ${b.minutes} minutes, ${b.items} items. Read from the ${b.version} MSDE blueprint.`;
}

function resultSection(r, availability) {
  return card(
    "What this lab may say today",
    h(
      "ul",
      {},
      h("li", {}, `Readiness: ${r.wida.hasData ? "available" : "not available"} — the demand map and the plan.`),
      h("li", {}, `Historical forecast: not available — ${availability.rows.find((x) => x.id === "historical").reason}`),
      h("li", {}, `MSTAR forecast: not available — ${availability.rows.find((x) => x.id === "mstar").reason}`),
    ),
    h("p", { class: "msx-hint" }, OFFICIAL_NOTE),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------------------------------------

const lines = (text) => String(text || "").split("\n").map((x) => x.trim()).filter(Boolean);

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
  const r = currentReadiness();
  const student = currentStudent();
  if (!student || !r) return note("Choose a student in the Workspace.", "warn");
  const plan = currentPlan();
  if (!plan)
    return section(
      "msx-plan-empty",
      "No plan yet",
      `${student.name} · ${SUBJECTS[ws.subject].label}`,
      button("Generate a plan", () => {
        const p = buildPlan({ student, readiness: r, weeks: ws.weeks, subject: ws.subject, grade: r.grade, synthetic: ws.mode === "demo" });
        setPlan(p);
        render();
      }, { kind: "btn-primary" }),
      h("p", { class: "msx-hint" }, "The plan is a proposal built from the demand map and the WIDA profile. You edit it, print it and run it."),
    );
  const obs = observationsFor(ws.studentId);
  const fade = fadeAdvice(plan, obs);
  const familyEN = familySummary(plan, "en");
  const familyES = familySummary(plan, "es");
  const update = (patch) => setPlan({ ...currentPlan(), ...patch, updatedAt: new Date().toISOString() });
  return h(
    "div",
    { class: "msx-stack" },
    h(
      "div",
      { class: "msx-section-head" },
      h("h2", { tabindex: "-1" }, `${plan.studentName} — ${plan.subjectLabel}`),
      h("p", { class: "msx-lead" }, `${plan.weeks}-week cycle from ${plan.startDate}. ${plan.order}.`),
      plan.synthetic ? note("This plan uses fictional demonstration data.", "warn") : null,
    ),
    h(
      "div",
      { class: "msx-actions no-print" },
      select(
        CYCLE_WEEKS.map((w) => ({ value: w, label: `${w} weeks` })),
        { id: "msxPlanWeeks", value: plan.weeks, label: "Cycle length", onChange: (v) => {
          const fresh = buildPlan({ student, readiness: r, weeks: Number(v), subject: ws.subject, grade: r.grade, startDate: plan.startDate, synthetic: ws.mode === "demo" });
          setPlan({ ...fresh, note: plan.note });
          render();
        } },
      ),
      h("div", { class: "msx-field-wrap" }, h("label", { class: "msx-field", for: "msxStart" }, h("span", { class: "msx-field-label" }, "Start date")), h("input", { id: "msxStart", type: "date", class: "msx-input", value: plan.startDate, on: { change: (e) => update({ startDate: e.target.value }) } })),
      button("Print plan", () => printHTML(planHTML(plan)), { kind: "btn-primary" }),
      button("Plan JSON", () => download(`mstar-plan-${slug(plan.studentName)}.json`, planJSON(plan), "application/json"), { kind: "btn-secondary" }),
      button("Plan CSV", () => download(`mstar-plan-${slug(plan.studentName)}.csv`, planCSV(plan), "text/csv"), { kind: "btn-secondary" }),
      button("Family summary (English)", () => printHTML(familyHTML(familyEN)), { kind: "btn-secondary" }),
      button("Resumen familiar (español)", () => printHTML(familyHTML(familyES)), { kind: "btn-secondary" }),
    ),
    card("Evidence behind this plan", h("ul", {}, h("li", {}, plan.evidence.wida), h("li", {}, plan.evidence.academic), h("li", {}, `Evidence completeness: ${plan.evidence.completeness}`))),
    card(
      "Priority needs",
      h("ul", {}, plan.priorities.map((p) => h("li", {}, h("strong", {}, p.label), ` (${p.className}) — ${p.why}`))),
      plan.originalActivity.length ? details("Original activity (editable)", h("div", {}, plan.originalActivity.map((a) => h("div", {}, h("h4", {}, a.title), h("ol", {}, a.steps.map((s) => h("li", {}, s))))))) : null,
    ),
    h(
      "div",
      { class: "msx-grid-2" },
      card("Standards", h("ul", {}, plan.standards.map((s) => h("li", {}, h("span", {}, s.academic), h("span", { class: "msx-hint" }, s.wida))))),
      card("Vocabulary and language functions", h("p", {}, plan.vocabulary.join(", ")), h("ul", { class: "msx-tight" }, plan.languageFunctions.map((f) => h("li", {}, f)))),
    ),
    card(
      "Objectives (editable)",
      plan.objectives.map((o, i) =>
        h(
          "div",
          { class: "msx-objective" },
          editableBlock(`Content objective ${i + 1}`, `msxObjC${i}`, o.content, (v) => {
            const next = plan.objectives.map((x, j) => (j === i ? { ...x, content: v } : x));
            update({ objectives: next });
          }, 2),
          editableBlock(`Language objective ${i + 1}`, `msxObjL${i}`, o.language, (v) => {
            const next = plan.objectives.map((x, j) => (j === i ? { ...x, language: v } : x));
            update({ objectives: next });
          }, 2),
        ),
      ),
    ),
    card(
      "Success criteria (editable, one per line)",
      editableBlock("Success criteria", "msxCriteria", plan.successCriteria.join("\n"), (v) => update({ successCriteria: lines(v) }), 5),
    ),
    card(
      "Weekly actions (editable, one per line)",
      editableBlock("Weekly actions", "msxWeeks2", plan.weeklyActions.join("\n"), (v) => update({ weeklyActions: lines(v) }), 10),
    ),
    card(
      "Supports, feedback and fading",
      h("h4", {}, "Supports"),
      h("ul", {}, plan.supports.map((s) => h("li", {}, s))),
      h("h4", {}, "Feedback and revision"),
      h("ul", {}, plan.feedbackLoop.map((s) => h("li", {}, s))),
      h("h4", {}, "Fade criteria"),
      h("ul", {}, plan.fadeCriteria.map((f) => h("li", {}, f.fade))),
      h("p", { class: `msx-note is-${fade.status === "fade" ? "ok" : "info"}` }, `Fading advice: ${fade.text}`),
      h("p", { class: "msx-hint" }, "Classroom supports are not testing accommodations. Any accommodation comes from the student's approved plan."),
    ),
    card(
      "Independent transfer and monitoring",
      h("p", {}, plan.transfer.task),
      h("ul", {}, plan.transfer.criteria.map((c) => h("li", {}, c))),
      h("ul", {}, plan.monitoring.measure.map((m) => h("li", {}, m))),
      h("p", { class: "msx-hint" }, `${plan.monitoring.cadence} ${plan.monitoring.note}`),
      h("h4", {}, "Review dates"),
      h("ul", {}, plan.reviewDates.map((d) => h("li", {}, `Week ${d.week}, ${d.date}: ${d.what}`))),
    ),
    plan.resources.length
      ? card("Resources in this plan", h("ul", {}, plan.resources.map((res) => h("li", {}, h("a", { href: res.url }, res.title), h("span", { class: "msx-hint" }, ` — ${res.why}`)))))
      : null,
    card("Family summaries", h("p", {}, "Two versions, written for families. Review before sharing; nothing is sent from this page."), h("h4", {}, familyEN.title), h("ul", {}, familyEN.lines.map((l) => h("li", {}, l))), note(familyEN.note, "warn"), h("h4", {}, familyES.title), h("ul", { lang: "es" }, familyES.lines.map((l) => h("li", {}, l))), note(familyES.note, "warn")),
    card("Limitations", h("ul", {}, plan.limitations.map((l) => h("li", {}, l))), h("p", { class: "msx-hint" }, OFFICIAL_NOTE)),
    card("Edit note", editableBlock("Teacher note for this cycle", "msxPlanNote", plan.note || "", (v) => update({ note: v }), 3)),
  );
}

const slug = (s) => String(s || "student").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function planCSV(plan) {
  const rows = [
    ["Plan", plan.studentName, plan.subjectLabel, `${plan.weeks} weeks from ${plan.startDate}`],
    ["Evidence", plan.evidence.wida, plan.evidence.academic, plan.evidence.completeness],
    ...plan.priorities.map((p) => ["Priority", p.label, p.className, p.why]),
    ...plan.standards.map((s) => ["Standard", s.academic, s.wida, ""]),
    ...plan.objectives.flatMap((o) => [["Objective", o.content, o.language, ""]]),
    ...plan.successCriteria.map((c) => ["Success criterion", c, "", ""]),
    ...plan.weeklyActions.map((a) => ["Weekly action", a, "", ""]),
    ...plan.monitoring.measure.map((m) => ["Monitoring", m, "", ""]),
    ["Limitation", OFFICIAL_NOTE, "", ""],
  ];
  return toCSV(["Section", "Text", "Text 2", "Text 3"], rows);
}

function familyHTML(summary) {
  return `<!doctype html><html lang="${summary.lang}"><head><meta charset="utf-8"><title>${summary.title}</title>
<style>body{font:17px/1.6 system-ui,sans-serif;color:#24323f;padding:28px;max-width:680px}h1{font-size:23px;color:#17324d}li{margin:10px 0}.note{margin-top:22px;padding:12px 14px;background:#f7f4ec;border-left:4px solid #f2c15b;font-size:14px}</style></head>
<body><h1>${summary.title}</h1><ul>${summary.lines.map((l) => `<li>${escapeText(l)}</li>`).join("")}</ul>
<p class="note">${escapeText(summary.note)} ${escapeText(OFFICIAL_NOTE)}</p></body></html>`;
}

const escapeText = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// ---------------------------------------------------------------------------------------------------------
// Groups
// ---------------------------------------------------------------------------------------------------------

function groupsView() {
  const build = () => {
    const bundles = Object.fromEntries(ws.students.map((st) => [st.id, bundleFor(st.id)]));
    ws.groupDraft = recommendGroups({ students: ws.students, bundles, subject: ws.subject });
    render();
  };
  if (!ws.groupDraft)
    return section(
      "msx-groups",
      "Flexible groups",
      "Temporary groups built on a shared demand and a shared language band, not on the Overall score.",
      button("Build groups for this class", build, { kind: "btn-primary" }),
      h("p", { class: "msx-hint" }, "Small classes do not support statistical clustering. The rule is written out so you can check it and move any student."),
    );
  const g = ws.groupDraft;
  return section(
    "msx-groups",
    `Groups: ${SUBJECTS[ws.subject].label}`,
    g.rule,
    h("div", { class: "msx-actions no-print" }, button("Rebuild", build, { kind: "btn-secondary" }), button("Print group plans", () => printHTML(groupsHTML(g)), { kind: "btn-secondary" })),
    note(g.caveat, "warn"),
    g.groups.map((group) =>
      card(
        group.name,
        h("p", {}, group.rationale),
        h("ul", { class: "msx-tight" }, group.members.map((m) => h("li", {}, `${m.name}${m.level != null ? ` — WIDA ${m.level.toFixed(1)}` : ""}`))),
        h("h4", {}, "Priorities"),
        h("ul", { class: "msx-tight" }, group.priorities.map((p) => h("li", {}, p))),
        h("h4", {}, "Activities"),
        h("ol", { class: "msx-tight" }, group.activities.map((a) => h("li", {}, a))),
        h("h4", {}, "Formative check"),
        h("p", {}, group.formative),
        h("p", { class: "msx-hint" }, `Regroup when: ${group.regroupWhen}`),
        h(
          "div",
          { class: "no-print msx-field-wrap" },
          h("label", { class: "msx-field", for: `move-${group.id}` }, h("span", { class: "msx-field-label" }, "Move a student into this group")),
          select(
            [{ value: "", label: "Choose a student" }, ...ws.students.filter((st) => !group.members.some((m) => m.studentId === st.id)).map((st) => ({ value: st.id, label: st.name }))],
            {
              id: `move-${group.id}`,
              value: "",
              onChange: (v) => {
                if (!v) return;
                const member = { studentId: v, name: ws.students.find((s) => s.id === v)?.name, level: bundleFor(v)?.wida?.overall ?? null };
                group.members.push(member);
                render();
                ws.announce(`${member.name} moved into ${group.name}.`);
              },
            },
          ),
        ),
      ),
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
// Progress and scenarios
// ---------------------------------------------------------------------------------------------------------

function progressView() {
  const r = currentReadiness();
  const student = currentStudent();
  if (!student || !r) return note("Choose a student in the Workspace.", "warn");
  const obs = observationsFor(ws.studentId);
  const summary = progressSummary(obs);
  const traj = trajectory({ wida: r.wida, observations: obs });
  const attempts = attemptSummary(obs);
  const plan = currentPlan();
  const fade = plan ? fadeAdvice(plan, obs) : null;
  return h(
    "div",
    { class: "msx-stack" },
    section("msx-progress", "Progress monitoring", summary.statement),
    h(
      "div",
      { class: "msx-grid-2" },
      card(
        "Record evidence",
        h(
          "form",
          { class: "msx-form", on: { submit: (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const res = validateObservation({
              studentId: ws.studentId,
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
          } },
        },
          field("Kind of evidence", h("select", { name: "kind", class: "msx-select", id: "msxObsKind" }, OBSERVATION_KINDS.map((k) => h("option", { value: k.id }, k.label))), { hint: "An independent transfer attempt is the only one that counts as independence." }),
          field("Demand", h("select", { name: "demand", class: "msx-select", id: "msxObsDemand" }, [{ value: "", label: "General" }, ...demandsFor(ws.subject, r.grade).map((d) => ({ value: d.id, label: d.label }))].map((o) => h("option", { value: o.value }, o.label))), {}),
          field("Score", h("select", { name: "score", class: "msx-select", id: "msxObsScore" }, [{ value: "", label: "No score" }, ...SCORES.map((s) => ({ value: s.value, label: `${s.value} — ${s.label}` }))].map((o) => h("option", { value: o.value }, o.label))), {}),
          field("Date", h("input", { name: "date", id: "msxObsDate", type: "date", class: "msx-input", value: new Date().toISOString().slice(0, 10) }), {}),
          field("What did you see?", h("textarea", { name: "note", id: "msxObsNote", class: "msx-textarea", rows: 3, maxlength: 400 }), { hint: "No names of other students. Delete this note at any time." }),
          button("Save observation", null, { kind: "btn-primary", submit: true }),
        ),
      ),
      card(
        "Attempts by demand",
        attempts.length ? h("ul", {}, attempts.map((a) => h("li", {}, `${a.key}: ${a.first}/3 then ${a.last}/3 (${a.n} record${a.n === 1 ? "" : "s"}). ${a.note}`))) : h("p", {}, "No scored attempts yet."),
        fade ? h("p", { class: "msx-note is-info" }, `Fading advice: ${fade.text}`) : null,
      ),
    ),
    card(
      "Learning trajectory",
      h("h4", {}, "Observed WIDA change (comparable reports only)"),
      traj.observed.length
        ? h("ul", {}, traj.observed.map((o) => h("li", {}, `${o.key}: ${o.fromYear} to ${o.toYear}, ${o.change > 0 ? "+" : ""}${o.change.toFixed(1)}. ${o.note}`)))
        : h("p", {}, "No two comparable reports on file, so there is no observed growth to show. Levels from before and after the 2025-26 reset are never joined."),
      h("h4", {}, "Classroom evidence timeline"),
      traj.events.length ? h("ol", { class: "msx-timeline" }, traj.events.map((e) => h("li", {}, h("strong", {}, e.date), ` · ${e.label}`, e.text ? ` — ${e.text}` : ""))) : h("p", {}, "Nothing recorded yet."),
      h("h4", {}, "Revised predictions"),
      h("p", {}, traj.revised.reason),
      details("What is growth and what is not", h("ul", {}, traj.separation.map((s) => h("li", {}, s))), h("p", { class: "msx-hint" }, "A readiness statement moves when you add evidence. That is not student growth.")),
    ),
    card("Scenario explorer", scenarioControls(r), note(DISCLAIMER, "warn")),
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
    {},
    h("p", {}, "Change an input and see what the same rules would say. The cognitive demand does not change; only the evidence does."),
    ["Listening", "Speaking", "Reading", "Writing"].map((d) =>
      base[d] == null
        ? null
        : h(
            "div",
            { class: "msx-slider" },
            h("label", { for: `sc-${d}` }, `${d}: `, h("strong", {}, (state[d] ?? base[d]).toFixed(1))),
            h("input", { id: `sc-${d}`, type: "range", min: "1", max: "6", step: "0.1", value: state[d] ?? base[d], on: { input: (e) => on(d, e.target.value) } }),
          ),
    ),
    h("p", { class: "msx-note" }, result.summary),
    result.deltas.length ? h("ul", {}, result.deltas.map((d) => h("li", {}, `${d.label}: ${d.before} to ${d.after}`))) : null,
    h("p", { class: "msx-hint" }, `Content or language now: ${result.differentiation.label}. ${result.differentiation.text}`),
    h("p", { class: "msx-hint" }, result.forecast.reason),
    leverage.length
      ? details("Which evidence would change the most", h("ul", {}, leverage.map((l) => h("li", {}, l.text))))
      : null,
  );
}

// ---------------------------------------------------------------------------------------------------------
// Evidence
// ---------------------------------------------------------------------------------------------------------

function evidenceView() {
  const student = currentStudent();
  const r = currentReadiness();
  const b = bundleFor(ws.studentId);
  const mine = ws.academic.filter((a) => a.studentId === ws.studentId);
  return h(
    "div",
    { class: "msx-stack" },
    section(
      "msx-evidence",
      "Evidence",
      "WIDA results come from the Teacher Hub. Academic evidence you add here stays in this browser.",
      b
        ? card(
            "What is missing",
            h("ul", {}, b.gaps.map((g) => h("li", {}, h("strong", {}, g.what), ` — ${g.why} `, h("span", { class: "msx-hint" }, `(${g.how}; ${g.effort})`)))),
            button("Print this gap report", () => printHTML(gapReportHTML({ studentName: student?.name || "Student", gaps: b.gaps, synthetic: ws.mode === "demo" })), { kind: "btn-secondary" }),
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
          { class: "msx-form", on: { submit: (e) => {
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
            if (String(fd.get("year") || "") && !/^\d{4}-\d{2}$/.test(String(fd.get("year")))) problems.push("School year must look like 2025-26.");
            if (problems.length) {
              ws.announce(problems.join(" "));
              return;
            }
            ws.academic = [...ws.academic, {
              id: `ac-${Date.now().toString(36)}`,
              studentId: ws.studentId,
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
            }];
            saveAcademic(ws.mode, ws.academic);
            ws.bundles.clear();
            render();
            ws.announce("Academic evidence saved on this device.");
          } },
        },
          field("Subject", h("select", { name: "subject", id: "acSubject", class: "msx-select" }, SUBJECT_IDS.map((s) => h("option", { value: s, selected: s === ws.subject }, SUBJECTS[s].label))), {}),
          field("Assessment", h("select", { name: "kind", id: "acKind", class: "msx-select" }, ACADEMIC_KINDS.map((k) => h("option", { value: k.id }, k.label))), {}),
          field("School year", h("input", { name: "year", id: "acYear", class: "msx-input", value: ws.year, inputmode: "numeric" }), {}),
          field("Grade", h("input", { name: "grade", id: "acGrade", class: "msx-input", value: r?.grade ?? "", inputmode: "numeric" }), {}),
          field("Level", h("input", { name: "level", id: "acLevel", class: "msx-input", inputmode: "decimal" }), { hint: "For MCAP: 1 to 4. For MSTAR: leave blank until MSDE publishes its levels." }),
          field("Score", h("input", { name: "score", id: "acScore", class: "msx-input", inputmode: "numeric" }), {}),
          field("Percent correct", h("input", { name: "percent", id: "acPercent", class: "msx-input", inputmode: "numeric" }), {}),
          field("Date", h("input", { name: "date", id: "acDate", type: "date", class: "msx-input" }), {}),
          field("Note", h("input", { name: "note", id: "acNote", class: "msx-input", maxlength: 200 }), {}),
          h("label", { class: "msx-check" }, h("input", { type: "checkbox", name: "verified" }), " I checked this against the score report"),
          button("Save result", null, { kind: "btn-primary", submit: true }),
        ),
      ),
      card(
        "Import a spreadsheet (CSV)",
        h("p", { class: "msx-hint" }, "Copy the district export or the first sheet of a workbook into a CSV. Every row is checked before anything is saved, and the whole import can be undone."),
        h("div", { class: "msx-actions" }, button("Download blank template", () => download("mstar-evidence-template.csv", TEMPLATE_CSV, "text/csv"), { kind: "btn-secondary" })),
        h("div", { class: "msx-field-wrap" },
          h("label", { class: "msx-field", for: "msxCsv" }, h("span", { class: "msx-field-label" }, "CSV text")),
          h("textarea", { id: "msxCsv", class: "msx-textarea", rows: 6, placeholder: TEMPLATE_HEADERS.join(",") }),
        ),
        button("Preview import", () => {
          const text = document.getElementById("msxCsv").value;
          if (!text.trim()) {
            ws.announce("Paste some CSV first.");
            return;
          }
          ws.importState = buildPreview({ text, students: ws.students, existing: ws.academic, schoolYear: ws.year });
          render();
        }, { kind: "btn-primary" }),
        ws.importState ? importPreview() : null,
      ),
    ),
    card(
      "Academic evidence on file",
      dataTable(
        "Academic results for this student",
        ["Assessment", "Subject", "Year", "Standing", "Source", "Remove"],
        mine.map((a) => [
          `${a.kind}${a.level != null ? ` · level ${a.level}` : a.percent != null ? ` · ${a.percent}%` : a.score != null ? ` · ${a.score}` : ""}`,
          SUBJECTS[a.subject]?.label || a.subject,
          a.year || "—",
          a.verified ? "Checked" : "Not checked",
          a.source === "import" ? "Imported" : a.source === "demo" ? "Demonstration" : "Typed",
          button("Remove", () => {
            ws.academic = ws.academic.filter((x) => x.id !== a.id);
            saveAcademic(ws.mode, ws.academic);
            ws.bundles.clear();
            render();
            ws.announce("Result removed.");
          }, { kind: "btn-quiet", ariaLabel: `Remove ${a.kind} ${a.year}` }),
        ]),
      ),
      ws.mode === "demo" ? note("Demonstration records are fictional. Changes here are not saved to your class.", "warn") : null,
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
      ? dataTable("Rows ready to import", ["Student", "Subject", "Assessment", "Year", "Value"], p.accepted.map((a) => [ws.students.find((s) => s.id === a.studentId)?.name || "Unknown", SUBJECTS[a.subject]?.label || a.subject, a.kind, a.year, a.level != null ? `level ${a.level}` : a.percent != null ? `${a.percent}%` : String(a.score ?? "—")]))
      : null,
    p.rejected.length ? details("Refused rows", h("ul", {}, p.rejected.map((r) => h("li", {}, `Line ${r.line}: ${r.problems.join(" ")}`)))) : null,
    p.duplicates.length ? details("Duplicates skipped", h("ul", {}, p.duplicates.map((d) => h("li", {}, `Line ${d.line}: already on file.`)))) : null,
    h("div", { class: "msx-actions" },
      button(`Import ${p.accepted.length} record${p.accepted.length === 1 ? "" : "s"}`, () => {
        const { list, undo, summary } = commitImport(ws.academic, p);
        ws.academic = list;
        saveAcademic(ws.mode, ws.academic);
        ws.importState = { ...p, undo, committed: true, summary };
        ws.bundles.clear();
        render();
        ws.announce(summary);
      }, { kind: "btn-primary", disabled: !p.accepted.length }),
      p.undo ? button("Undo this import", () => {
        const before = undoImport(ws.importState.undo);
        if (!before) return;
        ws.academic = before;
        saveAcademic(ws.mode, ws.academic);
        ws.importState = null;
        ws.bundles.clear();
        render();
        ws.announce("Import undone.");
      }, { kind: "btn-secondary" }) : null,
    ),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Methods
// ---------------------------------------------------------------------------------------------------------

function methodsView() {
  const gate = activationGate("ordinal-logistic", null);
  const problems = registryProblems(SOURCE_REGISTRY);
  return h(
    "div",
    { class: "msx-stack" },
    section("msx-methods", "Methods, models and sources", "What this lab does, what it does not do, and how a number would reach a teacher if one were validated."),
    card(
      "Capability ladder",
      dataTable("Capabilities", ["Level", "Capability", "Status", "Produces", "Gate"], LADDER.map((l) => [l.level, l.label, pill(l.status, l.status === "available" ? "active" : "quiet"), l.produces, l.gate])),
      h("p", { class: "msx-hint" }, "A, readiness, is available now. B and C stay closed until a model passes every criterion below."),
    ),
    card(
      "Models evaluated",
      dataTable(
        "Model registry",
        ["Model", "Family", "Status", "Built", "Trained on", "Why it is here"],
        MODEL_REGISTRY.map((m) => [m.label, m.family, m.status, m.built ? "Yes" : "No", m.trainedOn, m.limitations[0]]),
      ),
      details("The gate every model must pass", h("ul", {}, Object.entries(ACCEPTANCE).map(([k, v]) => h("li", {}, h("strong", {}, k), `: ${Array.isArray(v) ? v.join(" to ") : v}`))), h("p", {}, `Today the gate returns: ${gate.problems.join(" ")}`)),
    ),
    card(
      "Statistical work that is implemented and tested",
      h("ul", {},
        h("li", {}, "Metrics: MAE, RMSE, Brier score, log loss, ranked probability score, quadratic weighted kappa, calibration bins and expected calibration error, interval coverage and width."),
        h("li", {}, "Uncertainty: split-conformal quantiles, normal-theory intervals, and the reported standard error from ACCESS score reports."),
        h("li", {}, "Gates: minimum training and held-out sizes, two outcome years, calibration, coverage, subgroup calibration and an artifact checksum."),
        h("li", {}, "Reused engine: the studio's own ridge and validation code (access-practice-lab/src/predict), so the lab does not carry a second statistics library."),
      ),
      h("p", { class: "msx-hint" }, "None of this is trained on student records in this build. The pipeline is reproducible and the activation record is empty on purpose."),
    ),
    card(
      "Sources",
      h("p", { class: "msx-hint" }, `Registry version ${SOURCE_REGISTRY.length} entries. “Read” means a person opened the document for this build.`),
      dataTable(
        "Source registry",
        ["Source", "Publisher", "Status", "Checked", "Limitation"],
        SOURCE_REGISTRY.map((s) => [s.url ? h("a", { href: s.url }, s.title) : s.title, s.publisher, s.status, s.readOn || "—", s.limitations]),
      ),
      problems.length ? note(`Registry problems: ${problems.join("; ")}`, "warn") : null,
      button("Print the methodology and model cards", () => printHTML(methodologyHTML({ ladder: LADDER, models: MODEL_REGISTRY, acceptance: ACCEPTANCE, sources: SOURCE_REGISTRY })), { kind: "btn-secondary" }),
    ),
    card(
      "What this lab will not do",
      h("ul", {},
        h("li", {}, "It will not show a probability, a predicted score or a proficiency expectation for MSTAR."),
        h("li", {}, "It will not convert an MCAP score into an MSTAR score, or compare them."),
        h("li", {}, "It will not join ACCESS results from before and after the 2025-26 reset."),
        h("li", {}, "It will not decide placement, services, exit, disability or accommodations."),
        h("li", {}, "It will not send anything off this device, or use an AI service."),
      ),
      h("p", { class: "msx-hint" }, OFFICIAL_NOTE),
      h("p", { class: "msx-hint" }, `Data notes: ${DEMANDS.math.length} mathematics, ${DEMANDS.ela.length} ELA, ${DEMANDS.science.length} science and ${DEMANDS.social.length} social studies demand${DEMANDS.math.length + DEMANDS.ela.length + DEMANDS.science.length + DEMANDS.social.length === 1 ? "" : "s"} are catalogued for grades 6-12. Sample year: ${DEMO_YEAR}.`),
    ),
  );
}

// ---------------------------------------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------------------------------------

load();

// A subject deep link (?subject=ela&student=…) is honoured on load; anything invalid falls back to the first student.
if (params.get("student") && params.get("student") !== CLASS && !ws.students.some((s) => s.id === params.get("student"))) ws.studentId = ws.students[0]?.id ?? null;

// Expose the state for the browser checks and the Rive/graphics hooks, exactly like the studio does.
globalThis.msxState = { ws, go, byId, applicableAssessments };
