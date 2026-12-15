// WIDA Data Intelligence Studio controller: mode (real / synthetic demo), Quick / Advanced view, the seven
// keyboard-accessible sections plus Import data (opened from the header), and the shared context every view
// reads. `?demo=1` opens the synthetic demo and `?tab=<id>` a section, so the Teacher Hub can link straight in.
import { domainEvidence } from "./bottleneck.js";
import { seedDemoState } from "./demo-seed.js";
import { demoClass, demoTrainingCohort } from "./demo.js";
import { CLASS_DATA_DEST, CLASS_DATA_TABS } from "./cd-tabs.js";
import { installClassData } from "./cd-ws.js";
import { classDataBar } from "./cd-ui.js";
import { clear, h, s } from "./dom.js";
import { evidenceKey } from "./domain-style.js";
import { forecastFor, transitionsByKey, validateAll } from "./forecast.js";
import { KEYS, loadRealStudents, loadState, read, saveState, write } from "./store.js";
import { bindCommandShortcut, openCommandPalette } from "./command-palette.js";
import { renderAsk } from "./view-ask.js";
import { renderClassroom } from "./view-classroom.js";
import { renderGlance } from "./view-glance.js";
import { renderLab } from "./view-lab.js";
import { dropZone, renderData, startManual } from "./view-data.js";
import { renderForecasts } from "./view-forecasts.js";
import { renderGrowth } from "./view-growth.js";
import { renderOverview } from "./view-overview.js";
import { renderPlanner } from "./view-planner.js";
import { renderReports } from "./view-reports.js";
import { renderStudents } from "./view-students.js";
import { renderMethods } from "./view-methods.js";
import { renderSettings } from "./view-settings.js";
import { renderToolkit } from "./view-toolkit.js";
import { preloadActivities } from "./practice.js";
import { showStep, tourCard } from "./tour.js";

const lazy = (file, name) => () => import(file).then((m) => m[name]);
const styleLoads = new Map();
const loadStylesheet = (href) => {
  if (!styleLoads.has(href)) {
    styleLoads.set(
      href,
      new Promise((resolve, reject) => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        link.onload = resolve;
        link.onerror = () => {
          styleLoads.delete(href);
          reject(new Error(`Could not load view styles: ${href}`));
        };
        document.head.append(link);
      }),
    );
  }
  return styleLoads.get(href);
};
const styled = (file, name, css) => () =>
  Promise.all([lazy(file, name)(), loadStylesheet(css)]).then(([renderView]) => renderView);
// Every leaf view. `dest` is the primary destination it sits under; the old `?tab=<id>` ids all still work.
// Views marked `load` are fetched the first time they are opened, which keeps the first paint light.
const TABS = [
  { id: "today", dest: "overview", label: "Today", load: lazy("./view-today.js", "renderToday") },
  { id: "glance", dest: "overview", label: "Class at a glance", render: renderGlance },
  { id: "overview", dest: "overview", label: "Student overview", render: renderOverview },
  { id: "usage", dest: "overview", label: "Usage & practice", load: lazy("./view-usage.js", "renderUsage") },
  { id: "sources", dest: "overview", label: "Data sources", load: styled("./view-sources.js", "renderSources", "/access-teacher/predictive/multisource.css?v=2026.12.14") },
  { id: "ask", dest: "overview", label: "Ask the data", render: renderAsk },
  { id: "students", dest: "students", label: "Student profiles", render: renderStudents },
  { id: "evidence", dest: "students", label: "Classroom evidence", load: lazy("./view-evidence.js", "renderEvidence") },
  { id: "growth", dest: "growth", label: "Growth", render: renderGrowth },
  { id: "forecasts", dest: "growth", label: "Forecasts & scenarios", render: renderForecasts },
  { id: "cohorts", dest: "growth", label: "Cohort & domain lab", load: lazy("./view-cohorts.js", "renderCohorts") },
  { id: "charts", dest: "growth", label: "Charts", load: lazy("./view-charts.js", "renderCharts") },
  { id: "radar", dest: "growth", label: "Reliable change radar", load: styled("./view-flagship-radar.js", "renderRadar", "/access-teacher/predictive/flagship.css?v=2026.12.14") },
  { id: "claims", dest: "growth", label: "Claim check: can I say this?", load: styled("./view-flagship-claims.js", "renderClaims", "/access-teacher/predictive/flagship.css?v=2026.12.14") },
  { id: "analysis", dest: "growth", label: "Statistical lab", load: styled("./view-analysis.js", "renderAnalysis", "/access-teacher/predictive/stat-tests.css?v=2026.12.14") },
  { id: "lab", dest: "growth", label: "Deeper tools", render: renderLab },
  ...CLASS_DATA_TABS,
  { id: "classroom", dest: "planning", label: "Classroom insights", render: renderClassroom },
  { id: "groups", dest: "planning", label: "Flexible groups", load: lazy("./view-groups.js", "renderGroups") },
  { id: "planner", dest: "planning", label: "Instructional planner", render: renderPlanner },
  { id: "curriculum-map", dest: "planning", label: "Scope & sequence", load: lazy("./view-curriculum-map.js", "renderCurriculumMap") },
  { id: "act", dest: "planning", label: "Act and assign", load: lazy("./view-act.js", "renderAct") },
  { id: "plans", dest: "planning", label: "Cycle plans", load: lazy("./view-plans.js", "renderPlans") },
  { id: "documents", dest: "documents", label: "Document studio", load: lazy("./view-documents.js", "renderDocuments") },
  { id: "reports", dest: "documents", label: "Reports", render: renderReports },
  { id: "toolkit", dest: "documents", label: "Toolkit", render: renderToolkit },
  { id: "methods", dest: "overview", label: "Methods and sources", render: renderMethods, hidden: true },
  { id: "settings", dest: "overview", label: "Data and privacy", render: renderSettings, hidden: true },
  { id: "data", dest: "overview", label: "Import data", render: renderData, hidden: true },
];
const DESTINATIONS = [
  { id: "overview", label: "Overview", lead: "What needs attention today" },
  { id: "students", label: "Students", lead: "One student at a time" },
  { id: "growth", label: "Growth", lead: "Comparable change and honest forecasts" },
  CLASS_DATA_DEST,
  { id: "planning", label: "Planning", lead: "Groups, plans and cycles" },
  { id: "documents", label: "Documents", lead: "Meetings, families and records" },
];
const leavesOf = (dest) => TABS.filter((t) => t.dest === dest && !t.hidden);
const tabDest = (id) => TABS.find((t) => t.id === id)?.dest || "overview";
const leafCache = new Map();
// Keep sample reminders useful for the teacher's current planning cycle. Synthetic results are historical examples;
// their recommendations and review dates should not age with the fixture.
const DEMO_TODAY = new Date();
let demoCache = null;

const root = document.getElementById("piApp");
const live = document.getElementById("piLive");

const ws = {
  mode: read(KEYS.mode, null) === "real" ? "real" : read(KEYS.mode, null) === "demo" ? "demo" : null,
  view: sessionGet("pi:view") === "advanced" ? "advanced" : "quick",
  tab: TABS.some((t) => t.id === sessionGet("pi:tab")) ? sessionGet("pi:tab") : "today",
  selected: null,
  sub: {},
  go(id) {
    ws.tab = id;
    sessionSet("pi:tab", id);
    render();
    document.getElementById("pi-panel")?.focus();
  },
  analystQuestion: "",
  announce(msg) {
    live.textContent = "";
    setTimeout(() => (live.textContent = msg), 30);
  },
  save() {
    if (!saveState(ws.mode, ws.state))
      ws.announce("This browser could not save the change (storage may be full).");
  },
  rerender: () => render(),
  reload: () => load(),
};

const params = new URLSearchParams(location.search);
if (params.get("demo") === "1") ws.mode = "demo";
// The hero's three questions open their views in place (keeps sample/my-class mode) and bring the panel into view.
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a[data-pi-go]");
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !TABS.some((t) => t.id === a.dataset.piGo)) return;
  e.preventDefault();
  ws.go(a.dataset.piGo);
  document.getElementById("pi-panel")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});
let startTour = params.get("tour") === "1";
if (TABS.some((t) => t.id === params.get("tab"))) ws.tab = params.get("tab");
// ?tab=toolkit&tool=goals opens one Toolkit tool (the Language Page links straight to the goal-setting form).
if (/^[a-z]{3,12}$/.test(params.get("tool") || "")) ws.sub.toolkit = params.get("tool");

function sessionGet(k) {
  try {
    return sessionStorage.getItem(k);
  } catch {
    return null;
  }
}
function sessionSet(k, v) {
  try {
    sessionStorage.setItem(k, v);
  } catch {
    /* private mode: the choice simply is not remembered */
  }
}

bindCommandShortcut(() => ws);
// Usage, cohort-lab, palette and report styles load after first paint so they never block the shell.
document.head.append(h("link", { rel: "stylesheet", href: "/access-teacher/predictive/studio-insights.css?v=2026.12.12" }));

function load() {
  ws.live = null;
  preloadActivities(() => render());
  if (ws.mode === "demo") {
    demoCache ||= (() => {
      const byKey = transitionsByKey(demoTrainingCohort());
      return {
        byKey,
        validations: validateAll(byKey, { asOf: DEMO_TODAY.toISOString().slice(0, 10) }),
        students: demoClass(),
      };
    })();
    Object.assign(ws, demoCache, { today: DEMO_TODAY });
  } else {
    const students = loadRealStudents();
    // First visit with no class data: open the sample class so there is something to explore.
    if (ws.mode === null && !students.length) {
      ws.mode = "demo";
      return load();
    }
    ws.mode = "real";
    const byKey = transitionsByKey(students);
    Object.assign(ws, { students, byKey, validations: validateAll(byKey), today: new Date() });
  }
  ws.state = loadState(ws.mode);
  if (ws.mode === "demo") ws.state = seedDemoState(ws.state, ws.students, ws.today);
  installClassData(ws);
  if (!ws.students.some((s) => s.id === ws.selected)) ws.selected = ws.students[0]?.id || null;
  const fc = new Map();
  const ev = new Map();
  ws.forecast = (student, key, threshold = null) => {
    const k = `${student.id}|${key}|${threshold}`;
    if (!fc.has(k))
      fc.set(
        k,
        forecastFor({
          student,
          key,
          validations: ws.validations,
          byKey: ws.byKey,
          threshold,
          today: ws.today,
        }),
      );
    return fc.get(k);
  };
  ws.evidence = (student) => {
    if (!ev.has(student.id))
      ev.set(student.id, domainEvidence(student, { now: ws.today.getTime() }));
    return ev.get(student.id);
  };
  ws.student = () => ws.students.find((s) => s.id === ws.selected) || null;
  // The group planner hands its plan to the Document Studio, pre-set to the grouping roster for the whole class.
  ws.exportGroupPlan = () => {
    ws.sub.docs = { who: "group", source: "class", picked: [], family: "instructional", template: "inst-grouping-roster", selection: {}, edits: {}, lang: "en", domain: "", key: "", status: "" };
    ws.go("documents");
  };
  if (startTour && ws.mode === "demo") {
    startTour = false;
    showStep(ws, 0);
    return;
  }
  render();
}

const ICONS = {
  glance: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  ask: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M9 9a2 2 0 1 1 3 1.7c-.6.4-1 .8-1 1.3",
  overview: "M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z",
  students: "M16 11a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0M12 3a4 4 0 1 1 0 8",
  growth: "M3 17l6-6 4 4 8-8M14 7h7v7",
  forecasts: "M3 3v18h18M7 14l3-3 3 3 5-6",
  classroom: "M4 6h16M4 12h16M4 18h10",
  planner: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9",
  reports: "M6 2h9l5 5v15H6zM14 2v6h6M9 13h6M9 17h6",
  data: "M12 3v12M7 10l5 5 5-5M4 21h16",
  toolkit: "M14 7l3-3 3 3-3 3M3 21l8-8M9 3l2 2-6 6-2-2zM15 13l6 6-2 2-6-6",
  analysis: "M4 19V5m0 14h16M7 15l3-4 3 2 5-7M17 6h1v1",
  classdata: "M3 3v18h18M7 16v-5M12 16V7M17 16v-8",
  lab: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8",
};
export const icon = (id) =>
  s("svg", { viewBox: "0 0 24 24", class: "pi-ico", "aria-hidden": "true", focusable: "false" }, s("path", { d: ICONS[id] || ICONS.overview }));

function setMode(mode) {
  if (ws.mode === mode) return;
  ws.mode = mode;
  write(KEYS.mode, mode);
  load();
  ws.announce(mode === "demo" ? "Sample class: fictional students to practice with." : "My class: your students on this device.");
}

function topbar() {
  const modeBtn = (mode, label) =>
    h(
      "button",
      { type: "button", class: `pi-mode${ws.mode === mode ? " is-on" : ""}`, "aria-pressed": String(ws.mode === mode), "data-mode-btn": mode, on: { click: () => setMode(mode) } },
      label,
    );
  const tech = h("input", { type: "checkbox", id: "piTech", checked: ws.view === "advanced" });
  tech.addEventListener("change", () => {
    ws.view = tech.checked ? "advanced" : "quick";
    sessionSet("pi:view", ws.view);
    render();
  });
  return h(
    "div",
    { class: "pi-topbar pi-controls" },
    h("div", { class: "pi-seg pi-modes", role: "group", "aria-label": "Which class" }, modeBtn("demo", "Sample class"), modeBtn("real", "My class")),
    h("label", { class: "pi-tech", for: "piTech" }, tech, " Show technical detail"),
    dataAnalysisMenu(),
    moreMenu(),
    h("button", { type: "button", class: "btn pi-quickjump", id: "piQuickJump", "aria-keyshortcuts": "Control+K Meta+K", on: { click: () => openCommandPalette(ws) } }, "Quick jump ⌘K"),
    h(
      "button",
      { type: "button", class: `btn pi-import${ws.tab === "data" ? " is-on" : ""}`, id: "piImportBtn", "aria-pressed": String(ws.tab === "data"), on: { click: () => ws.go("data") } },
      icon("data"),
      "Import scores",
    ),
  );
}

function banner() {
  if (ws.mode === "demo")
    return h(
      "div",
      { class: "pi-banner is-demo", role: "note", id: "piDemoBanner" },
      h("strong", {}, "Sample class. "),
      "12 fictional students with sample ACCESS and MODEL scores and sample practice activity. Practice with every tool here; nothing is real and nothing is saved to your class. ",
      h("button", { type: "button", class: "linkish", on: { click: () => setMode("real") } }, "Switch to my class"),
    );
  if (!ws.students.length) return null;
  return h(
    "div",
    { class: "pi-banner", role: "note" },
    h("strong", {}, "My class. "),
    `${ws.students.length} student${ws.students.length === 1 ? "" : "s"}, saved only in this browser. Nothing is uploaded.`,
  );
}

function welcome() {
  return h(
    "div",
    { class: "pi-welcome pi-onboard" },
    h("h2", {}, "Bring in your ACCESS scores"),
    h(
      "p",
      { class: "pi-welcome-lead" },
      "See what each score means, how students are growing, and what to teach next.",
    ),
    h(
      "div",
      { class: "pi-onboard-grid" },
      h(
        "div",
        { class: "pi-onboard-main", "data-welcome": "import" },
        dropZone(ws, { id: "piWelcomeFile", title: "Drop score files here" }),
      ),
      h(
        "div",
        { class: "pi-onboard-side" },
        h(
          "button",
          { type: "button", class: "pi-welcome-card", "data-welcome": "sample", on: { click: () => setMode("demo") } },
          h("span", { class: "pi-welcome-ico" }, icon("students")),
          h("strong", {}, "Try the sample class"),
          h("span", {}, "12 fictional students with sample scores. Nothing to set up."),
        ),
        h(
          "button",
          { type: "button", class: "pi-welcome-card", "data-welcome": "manual", on: { click: () => startManual(ws) } },
          h("span", { class: "pi-welcome-ico" }, icon("reports")),
          h("strong", {}, "Type scores by hand"),
          h("span", {}, "One student or a whole class, row by row, or paste from a spreadsheet."),
        ),
      ),
    ),
    h(
      "p",
      { class: "pi-onboard-foot" },
      s(
        "svg",
        { viewBox: "0 0 24 24", class: "pi-ico pi-onboard-lock", "aria-hidden": "true", focusable: "false" },
        s("path", { d: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4" }),
      ),
      " Scores stay on this device. Nothing is uploaded. ",
      h("a", { href: "?demo=1&tour=1", "data-welcome": "tour" }, "Take the 3-minute tour"),
    ),
  );
}

/**
 * Data analysis: one menu for the analysis surfaces, plus the MSTAR Predictions & Planning Lab, which is a
 * separate page (its own route) because it carries a state assessment registry and a plan workspace.
 */
function dataAnalysisMenu() {
  const item = (id, label, note) =>
    h(
      "button",
      { type: "button", class: "pi-more-item", "data-analysis": id, on: { click: (e) => (e.target.closest("details").open = false, ws.go(id)) } },
      h("strong", {}, label),
      h("span", {}, note),
    );
  const mstar = h(
    "button",
    {
      type: "button",
      class: "pi-more-item is-mstar",
      "data-analysis": "mstar",
      on: {
        click: () => {
          location.href =
            ws.mode === "demo" ? "/access-teacher/predictive/mstar/?demo=1" : "/access-teacher/predictive/mstar/";
        },
      },
    },
    h("strong", {}, "MSTAR Predictions & Planning"),
    h("span", {}, "Which Maryland test applies, what language it asks for, and the plan to teach it. Separate page."),
  );
  const research = h(
    "button",
    {
      type: "button",
      class: "pi-more-item is-research",
      "data-analysis": "research",
      on: { click: () => (location.href = "/access-teacher/predictive/research/") },
    },
    h("strong", {}, "Research & Lesson Planning Lab"),
    h("span", {}, "Explore learner growth patterns, Writing Revolution frames, lesson plans, and matched resources. Separate page."),
  );
  return h(
    "details",
    { class: "pi-more-menu pi-data-menu" },
    h("summary", { class: "btn small", "aria-label": "Data analysis: forecasts, statistical lab, charts, MSTAR planning, advanced research" }, "Data analysis"),
    h(
      "div",
      { class: "pi-more-pop" },
      item("forecasts", "Forecasts & scenarios", "What the validated models say, and what they refuse to say."),
      item("analysis", "Statistical lab", "Validation, calibration and model eligibility for this class."),
      item("charts", "Charts", "Domain profiles, growth and class patterns."),
      mstar,
      research,
    ),
  );
}

/** Settings and methodology live in one contextual menu instead of the main navigation. */
function moreMenu() {
  const item = (id, label, note) =>
    h(
      "button",
      { type: "button", class: "pi-more-item", "data-more": id, on: { click: (e) => (e.target.closest("details").open = false, ws.go(id)) } },
      h("strong", {}, label),
      h("span", {}, note),
    );
  return h(
    "details",
    { class: "pi-more-menu" },
    h("summary", { class: "btn small", "aria-label": "More: methods, sources, class data import, data and privacy" }, "More"),
    h(
      "div",
      { class: "pi-more-pop" },
      item("methods", "Methods and sources", "How each number is made, which WIDA sources it rests on, and what it cannot tell you."),
      item("cd-data", "Import class data", "Assessment scores by student and standard for the Class data section. Kept only on this device."),
      item("settings", "Data and privacy", "Where your data is kept, session-only mode, backup, and deleting everything."),
    ),
  );
}

/** MSTAR & Research Labs: separate pages, so they sit as direct links under Documents in the left rail. */
function mstarRailLink() {
  const href = ws.mode === "demo" ? "/access-teacher/predictive/mstar/?demo=1" : "/access-teacher/predictive/mstar/";
  return h(
    "div",
    { class: "pi-tabs pi-rail-link" },
    h("a", { href, id: "pi-rail-mstar", "data-analysis": "mstar" }, icon("lab"), h("span", {}, "MSTAR Predictions & Planning")),
    h("a", { href: "/access-teacher/predictive/research/", id: "pi-rail-research", "data-analysis": "research" }, icon("growth"), h("span", {}, "Research & Lesson Planner")),
  );
}

function destinationNav() {
  const list = h("nav", { class: "pi-side", "aria-label": "Data Studio menu" });
  const tl = h("div", { class: "pi-tabs", role: "tablist", "aria-label": "Studio destinations", "aria-orientation": "vertical" });
  const cur = tabDest(ws.tab);
  const go = (dest, focus) => {
    const keep = leavesOf(dest).some((t) => t.id === ws.sub.leaf?.[dest]) ? ws.sub.leaf[dest] : leavesOf(dest)[0].id;
    ws.go(keep);
    if (focus) document.getElementById(`pi-dest-${dest}`)?.focus();
  };
  const ICON_FOR = { overview: "overview", students: "students", growth: "growth", classdata: "classdata", planning: "planner", documents: "reports" };
  DESTINATIONS.forEach((d, i) =>
    tl.append(
      h(
        "button",
        {
          type: "button",
          role: "tab",
          id: `pi-dest-${d.id}`,
          "aria-selected": String(cur === d.id),
          "aria-controls": "pi-panel",
          tabindex: cur === d.id ? "0" : "-1",
          on: {
            click: () => go(d.id, false),
            keydown: (e) => {
              const n = DESTINATIONS.length;
              const to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
              if (to === undefined) return;
              e.preventDefault();
              go(DESTINATIONS[to].id, true);
            },
          },
        },
        icon(ICON_FOR[d.id]),
        h("span", {}, d.label),
      ),
    ),
  );
  list.append(tl, mstarRailLink());
  return list;
}

/** The leaf views inside the current destination, as a second row of tabs. */
function leafStrip() {
  const dest = tabDest(ws.tab);
  const leaves = leavesOf(dest);
  if (leaves.length < 2 || TABS.find((t) => t.id === ws.tab)?.hidden) return null;
  const strip = h("div", { class: "pi-leaves", role: "tablist", "aria-label": `${DESTINATIONS.find((d) => d.id === dest).label} sections` });
  const select = (id, focus) => {
    ws.sub.leaf = { ...(ws.sub.leaf || {}), [dest]: id };
    ws.tab = id;
    sessionSet("pi:tab", id);
    render();
    if (focus) document.getElementById(`pi-tab-${id}`)?.focus();
  };
  leaves.forEach((t, i) =>
    strip.append(
      h(
        "button",
        {
          type: "button",
          role: "tab",
          id: `pi-tab-${t.id}`,
          "aria-selected": String(ws.tab === t.id),
          "aria-controls": "pi-panel",
          tabindex: ws.tab === t.id ? "0" : "-1",
          on: {
            click: () => select(t.id, false),
            keydown: (e) => {
              const n = leaves.length;
              const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
              if (to === undefined) return;
              e.preventDefault();
              select(leaves[to].id, true);
            },
          },
        },
        t.label,
      ),
    ),
  );
  return strip;
}

/** Screens with no chart or forecast keep the workspace clean: no evidence key there. */
const KEY_HIDDEN = new Set(["data", "settings", "methods", "toolkit", "documents", "ask"]);

function render() {
  // A lazily loaded leaf (Charts, Cohorts) paints "Loading…" and then renders again when its module arrives.
  // That second render rebuilds the tab strip, so a tab button focused between the two renders ends up
  // detached and focus falls back to <body>: ArrowRight moved the tab but not the focus ring. Remember a
  // focused tab and put it back after the rebuild.
  const activeId = document.activeElement?.id || "";
  const keepTab = /^pi-(tab|dest)-[\w-]+$/.test(activeId) ? activeId : null;
  document.body.dataset.view = ws.view;
  document.body.dataset.mode = ws.mode;
  const tab = TABS.find((t) => t.id === ws.tab) || TABS[0];
  let panel;
  if (!ws.students.length && ws.mode === "real" && !["data", "toolkit", "methods", "settings"].includes(tab.id) && tab.dest !== "classdata") panel = welcome();
  else
    try {
      let draw = tab.render;
      if (!draw && tab.load) {
        draw = leafCache.get(tab.id);
        if (!draw) {
          tab
            .load()
            .then((fn) => {
              leafCache.set(tab.id, fn);
              if (ws.tab === tab.id) render();
            })
            .catch((e) => {
              leafCache.set(tab.id, () => h("p", { class: "pi-error", role: "alert" }, `This view could not be loaded: ${e.message}`));
              if (ws.tab === tab.id) render();
            });
          draw = () => h("p", { class: "pi-note", role: "status" }, "Loading…");
        }
      }
      panel = draw(ws);
    } catch (e) {
      panel = h("p", { class: "pi-error", role: "alert" }, `This view could not be built: ${e.message}`);
    }
  clear(root).append(
    topbar(),
    h(
      "div",
      { class: "pi-layout" },
      destinationNav(),
      h(
        "div",
        { class: "pi-content" },
        banner(),
        leafStrip(),
        KEY_HIDDEN.has(tab.id) ? null : evidenceKey({ collapsible: true }),
        tab.dest === "classdata" ? classDataBar(ws, tab.id) : null,
        h(
          "section",
          {
            id: "pi-panel",
            role: "tabpanel",
            "aria-labelledby": tab.hidden || leavesOf(tab.dest).length < 2 ? null : `pi-tab-${tab.id}`,
            "aria-label": tab.hidden || leavesOf(tab.dest).length < 2 ? tab.label : null,
            tabindex: "-1",
            class: "pi-panel",
          },
          panel,
        ),
        tourCard(ws),
      ),
    ),
  );
  if (keepTab) document.getElementById(keepTab)?.focus({ preventScroll: true });
  // Presentation hook: the Rive graphics (rive/studio.js) read the rendered workspace; nothing reads back here.
  globalThis.lpState = { ws, tab: ws.tab, root };
  document.dispatchEvent(new CustomEvent("lp:state", { detail: globalThis.lpState }));
}

load();

// The hero scene is optional art: when it is not there yet, the page keeps its data motif instead of a broken image.
const heroScene = document.querySelector(".pi-hero-scene");
if (heroScene) {
  const hero = heroScene.closest(".pi-hero");
  const hide = () => {
    heroScene.hidden = true;
    hero?.classList.remove("has-scene");
  };
  const show = () => hero?.classList.add("has-scene");
  heroScene.addEventListener("error", hide, { once: true });
  heroScene.addEventListener("load", show, { once: true });
  if (heroScene.complete) (heroScene.naturalWidth === 0 ? hide : show)();
}
