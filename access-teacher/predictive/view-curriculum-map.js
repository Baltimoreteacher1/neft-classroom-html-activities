import { CONTENT_AREAS, GRADE_CLUSTERS, DOMAIN_LIST } from "./instruction-data.js";
import { h } from "./dom.js";
import { classLanguageFocus, curriculumMapHtml, generateCurriculumMap } from "./curriculum-map-model.js";
import { sectionHead } from "./view-common.js";

const stateFor = (ws) => (ws.sub.curriculumMap ||= { title: "Integrated Language and Content Curriculum", gradeCluster: "6-8", contentArea: "ELD-SC", weeks: 36, unitCount: 9, focusDomain: "auto", topic: "", plan: null });
const option = (value, label, selected) => h("option", { value, selected: value === selected }, label);
const field = (label, control, id) => h("label", { class: "pi-cmap-field", for: id }, h("span", {}, label), control);

function makePlan(ws, values) {
  const observed = classLanguageFocus(ws.students);
  const focus = values.focusDomain === "auto" ? observed.domain : values.focusDomain;
  return generateCurriculumMap({ ...values, focusDomain: focus, focusSource: values.focusDomain === "auto" ? "data" : "teacher", focusCount: values.focusDomain === "auto" ? observed.count : 0, focusRecords: values.focusDomain === "auto" ? observed.records : 0, focusTied: values.focusDomain === "auto" && observed.tied.length > 1 });
}

function download(plan) {
  const blob = new Blob([curriculumMapHtml(plan)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = h("a", { href: url, download: `${plan.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "curriculum-plan"}.html` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function unitCard(unit) {
  return h("article", { class: "pi-cmap-unit" },
    h("p", { class: "pi-cmap-kicker" }, `UNIT ${unit.number} · ${unit.weeks} WEEKS · ${unit.klu.toUpperCase()}`),
    h("h3", {}, unit.focus),
    h("p", {}, h("strong", {}, "Essential question: "), unit.question),
    h("p", {}, h("strong", {}, "Content task: "), unit.contentTask),
    h("p", {}, h("strong", {}, "Language target: "), unit.languageTarget),
    h("p", {}, h("strong", {}, "Vocabulary: "), unit.vocabulary),
    h("p", {}, h("strong", {}, "Formative check: "), unit.formative),
    h("p", {}, h("strong", {}, "Performance evidence: "), unit.summative),
    h("h4", {}, "Language practice and activity links"),
    h("ul", { class: "pi-cmap-links" }, unit.domains.map((d) => h("li", {}, h("strong", {}, `${d.domain}: `), d.practice, d.activities.map((a) => h("a", { href: a.href, target: "_blank", rel: "noreferrer" }, ` ${a.title}`))))),
  );
}

function output(plan) {
  if (!plan) return h("p", { class: "pi-cmap-empty", role: "status" }, "Choose a course and generate the curriculum plan. The draft includes paced units, language targets, assessment evidence and activities from this site.");
  return h("div", { class: "pi-cmap-output", id: "pi-cmap-plan" },
    h("div", { class: "pi-cmap-actions" },
      h("button", { type: "button", class: "btn small", on: { click: () => window.print() } }, "Print / Save as PDF"),
      h("button", { type: "button", class: "btn small", on: { click: () => download(plan) } }, "Download editable HTML"),
    ),
    h("header", { class: "pi-cmap-cover" },
      h("p", { class: "pi-cmap-kicker" }, "CURRICULUM PLAN · TEACHER DRAFT"),
      h("h2", {}, plan.title),
      h("p", {}, `Grades ${plan.gradeCluster} · ${plan.contentArea} · ${plan.weeks} weeks · ${plan.unitCount} units`),
      h("p", {}, h("strong", {}, "Framework: "), plan.standard, " · ", plan.focusDomain, " language focus"),
      plan.localStandards ? h("p", {}, h("strong", {}, "Local content standards: "), plan.localStandards) : null,
      h("p", { class: "pi-cmap-note" }, plan.dataNote),
      h("p", { class: "pi-cmap-note" }, "WIDA advises interpreting 2025–26 ACCESS scores with caution. Check the current Language Charts and classroom work samples before adapting language goals or assessment."),
    ),
    h("section", { class: "pi-cmap-section" }, h("h2", {}, "Course design"),
      h("p", {}, "Students work with grade-level content while developing the language needed to make meaning, communicate and show what they know."),
      h("p", {}, h("strong", {}, "Framework alignment: "), "WIDA ELD Standards Framework 2020 edition. Unit tasks use the Key Language Uses as planning lenses and connect the selected content-area standard."),
      h("p", {}, h("strong", {}, "Pacing: "), "Units build from recounting and informing toward explaining and arguing. Each unit includes receptive and productive language practice, a formative check and performance evidence."),
    ),
    h("section", { class: "pi-cmap-section" }, h("h2", {}, "Scope and sequence"), ...plan.units.map(unitCard)),
    h("section", { class: "pi-cmap-section" }, h("h2", {}, "Assessment and review plan"), h("ol", {}, plan.assessments.map((x) => h("li", {}, x)))),
    h("section", { class: "pi-cmap-section" }, h("h2", {}, "Language access by proficiency range"), h("ul", {}, plan.differentiation.map((x) => h("li", {}, x)))),
    h("section", { class: "pi-cmap-section" }, h("h2", {}, "Framework and pacing notes"), h("ul", {}, plan.resources.map((r) => h("li", {}, h("a", { href: r.href, target: "_blank", rel: "noreferrer" }, r.title)))), h("p", { class: "pi-cmap-note" }, plan.pacingNote)),
  );
}

export function renderCurriculumMap(ws) {
  if (!document.querySelector('link[data-curriculum-map-css]')) document.head.append(h("link", { rel: "stylesheet", href: "/access-teacher/predictive/curriculum-map.css?v=2026.12.13", "data-curriculum-map-css": "" }));
  const s = stateFor(ws);
  const id = "pi-cmap";
  const select = (fieldName, label, choices, selected) => field(label, h("select", { id: `${id}-${fieldName}`, name: fieldName }, choices.map(([v, t]) => option(v, t, selected))), `${id}-${fieldName}`);
  const form = h("form", { class: "pi-cmap-form", on: { submit: (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const values = Object.fromEntries(data.entries());
    values.weeks = Number(values.weeks);
    values.unitCount = Number(values.unitCount);
    Object.assign(s, values, { plan: makePlan(ws, values) });
    ws.rerender();
    document.getElementById("pi-cmap-plan")?.scrollIntoView({ block: "start" });
  } } },
    field("Plan title", h("input", { id: `${id}-title`, name: "title", value: s.title, maxlength: "100", required: "" }), `${id}-title`),
    select("gradeCluster", "Grade cluster", GRADE_CLUSTERS.map((x) => [x, x === "K" ? "Kindergarten" : `Grades ${x}`]), s.gradeCluster),
    select("contentArea", "Classroom subject", CONTENT_AREAS.map((x) => [x.id, x.label]), s.contentArea),
    select("weeks", "Course length", [[18,"18 weeks"],[24,"24 weeks"],[30,"30 weeks"],[36,"36 weeks"],[40,"40 weeks"]], String(s.weeks)),
    select("unitCount", "Number of units", [4,6,8,9,10,12].map((x) => [String(x), `${x} units`]), String(s.unitCount)),
    select("focusDomain", "Language focus", [["auto", "Use class evidence"], ...DOMAIN_LIST.map((x) => [x, x])], s.focusDomain),
    field("Course topic or content thread (optional)", h("input", { id: `${id}-topic`, name: "topic", value: s.topic || "", maxlength: "120", placeholder: "For example: ecosystems or community change" }), `${id}-topic`),
    field("Local content standards (optional)", h("textarea", { id: `${id}-localStandards`, name: "localStandards", rows: "3", maxlength: "1200", placeholder: "Paste district or state standard codes and descriptions" }, s.localStandards || ""), `${id}-localStandards`),
    h("p", { class: "pi-cmap-help" }, "The evidence option looks for the domain most often lowest in each learner’s latest reported profile. It uses no names or individual results in the plan. You can select a focus yourself."),
    h("button", { type: "submit", class: "btn primary" }, s.plan ? "Update curriculum plan" : "Generate curriculum plan"),
  );
  return h("div", { class: "pi-stack pi-curriculum-map" },
    sectionHead("Scope & sequence", "Build a paced WIDA and content-area curriculum draft from class evidence, with links to Language Page activities."),
    h("p", { class: "pi-cmap-intro" }, "Create a complete course map for ESOL and a classroom subject. Review and adapt the draft to your local standards, adopted curriculum and school calendar."),
    form,
    output(s.plan),
  );
}
