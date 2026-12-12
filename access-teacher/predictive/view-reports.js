// Publisher Reporting Studio: Executive Class Briefing, Usage & Engagement Report, Student Analysis,
// Growth, Classroom, Bilingual Family Summary (EN / ES / Both), Forecast (only when validated), and
// Language Story. Built 100% on-device with inline vector charts, customizable local masthead, Copy
// executive summary, Print/Save PDF, and CSV export.
import { activityColumns } from "./charts2.js";
import { classArchetypes } from "./cohort-analytics.js";
import { fmt1, h, pct, table } from "./dom.js";
import { SERIES_KEYS } from "./forecast.js";
import { recordsToCSV } from "./import.js";
import { classSummary, comparableSteps, domainProfile, levelName } from "./interpret.js";
import { findingsFor } from "./planner.js";
import { practicePlan } from "./practice.js";
import { recordsOf } from "./records.js";
import {
  buildExecutiveText,
  classMedianSpreadSvg,
  levelBandBarSvg,
  reportMasthead,
  studentDomainBarsSvg,
} from "./report-visuals.js";
import { ASSESSMENTS, COMPOSITE_INFO, COMPOSITES, DOMAINS } from "./rules.js";
import { audit } from "./store.js";
import { classUsageReport, usageToCSV } from "./usage-analytics.js";
import { usageSummary } from "./usage.js";
import { assessmentLabel, emptyState, studentPicker, subnav } from "./view-common.js";
import { scoreTable } from "./view-overview.js";

const TYPES = [
  ["executive", "Executive brief"],
  ["student", "Student analysis"],
  ["usage", "Usage & engagement"],
  ["growth", "Growth"],
  ["class", "Classroom"],
  ["family", "Family summary"],
  ["forecast", "Forecast"],
  ["story", "Language story"],
];
const BULK = new Set(["family", "story", "student"]);

/** Optional local-only report masthead branding (school, teacher, term). Never leaves the browser. */
function brandEditor(ws) {
  const brand = (ws.state.reportBrand ||= { school: "", teacher: "", term: "" });
  const field = (id, key, label, placeholder) =>
    h(
      "label",
      { class: "pi-field", for: id },
      h("span", {}, label),
      h("input", {
        id,
        type: "text",
        maxlength: "80",
        placeholder,
        value: brand[key] || "",
        on: {
          change: (e) => {
            brand[key] = e.target.value.trim();
            ws.save();
            ws.rerender();
          },
        },
      }),
    );

  return h(
    "details",
    { class: "pi-card pi-more pi-pub-brand no-print" },
    h("summary", {}, "Customize report header (school, teacher, term — saved on this device)"),
    h(
      "div",
      { class: "pi-gl-filters" },
      field("piBrandSchool", "school", "School or program", "e.g. Harborview Middle School"),
      field("piBrandTeacher", "teacher", "Prepared by", "e.g. Mr. Neft, ESOL Dept."),
      field("piBrandTerm", "term", "Term or window", "e.g. Spring 2026 PLC Review"),
    ),
  );
}

/** Every result, grouped into eras that may be compared, with a sentence per era. */
function storyReport(ws, st) {
  const recs = recordsOf(st);
  if (!recs.length) return h("p", { class: "pi-note" }, "No results on file for this student.");
  const eras = new Map();
  for (const r of recs) {
    const gradeKey = r.grade == null ? "unrecorded" : String(r.grade);
    const key = `${ASSESSMENTS[r.assessmentType].short}|${r.scaleVersion}|${r.levelVersion}|${gradeKey}`;
    if (!eras.has(key)) eras.set(key, []);
    eras.get(key).push(r);
  }
  const sections = [...eras.entries()].map(([key, list]) => {
    const [test, , , gradeKey] = key.split("|");
    const grade = list[0].grade;
    const gradeLabel = grade == null ? "grade not recorded" : `grade ${grade}`;
    const first = list[0].composites.Overall.level;
    const last = list.at(-1).composites.Overall.level;
    const span =
      grade != null && list.length > 1 && first != null && last != null
        ? Math.round((last - first) * 10) / 10
        : null;
    return h(
      "section",
      { class: "pi-story-era" },
      h("h3", {}, `${test}, ${gradeLabel}: ${list[0].academicYear}${list.length > 1 ? ` to ${list.at(-1).academicYear}` : ""}`),
      h(
        "p",
        {},
        span == null
          ? gradeKey === "unrecorded"
            ? `${list.length} result${list.length === 1 ? "" : "s"} in this group. Grade is needed before proficiency levels can be compared.`
            : `${list.length} result${list.length === 1 ? "" : "s"} in this group.`
          : `Overall went from ${first.toFixed(1)} to ${last.toFixed(1)} (${span > 0 ? "+" : ""}${span.toFixed(1)}) across ${list.length} results.`,
      ),
      table(
        `${test} results`,
        ["Year", "Tested grade", "Date", ...DOMAINS, "Overall"],
        list.map((r) => [
          r.academicYear,
          r.grade ?? "—",
          r.administrationDate || "—",
          ...DOMAINS.map((d) => fmt1(r.domains[d].level)),
          fmt1(r.composites.Overall.level),
        ]),
      ),
    );
  });
  return frame(
    ws,
    "Language Story",
    `Language story: ${st.name}`,
    h(
      "div",
      {},
      h(
        "p",
        {},
        `${recs.length} result${recs.length === 1 ? "" : "s"} on file. Groups are kept apart where WIDA changed the test, scale, cut scores or tested grade. WIDA proficiency levels are grade-specific.`,
      ),
      ...sections,
      notes(ws, `story:${st.id}`),
    ),
    recs,
  );
}

/** The same report for every student, one per printed page. */
function bulkReports(ws, make) {
  return h(
    "div",
    { class: "pi-bulk", id: "piReport" },
    ws.students.map((st) => {
      const node = make(st);
      const inner = node.querySelector?.("#piReport") || node;
      inner.removeAttribute?.("id");
      inner.querySelectorAll?.(".no-print, .pi-subnav").forEach((x) => x.remove());
      return h("div", { class: "pi-bulk-page" }, inner);
    }),
  );
}

function frame(ws, badge, title, body, recs) {
  const dates = [...new Set(recs.map((r) => assessmentLabel(r, ASSESSMENTS)))];
  const sources = [...new Set(recs.map((r) => `${r.sourceType}${r.sourceVerified ? "" : " (unverified)"}`))];
  return h(
    "article",
    { class: "pi-report pi-pub-report", id: "piReport", "aria-label": title },
    reportMasthead({ ws, badge, title, dates, sources }),
    body,
  );
}

function notes(ws, key) {
  const t = h("textarea", {
    rows: 3,
    maxlength: "1200",
    "aria-label": "Teacher notes for this report",
    class: "pi-report-notes",
  });
  t.value = ws.state.notes[key] || "";
  t.addEventListener("change", () => {
    ws.state.notes[key] = t.value;
    ws.save();
  });
  return h("label", { class: "pi-field" }, h("span", {}, "Teacher notes"), t);
}

/** NEW: Publisher-grade Executive Class Briefing for PLCs, grade teams & school leaders. */
function executiveReport(ws) {
  const sum = classSummary(ws.students);
  const usage = classUsageReport(ws.students, { today: ws.today });
  const archetypes = classArchetypes(ws.students);
  const recs = sum.groups.flatMap((g) => g.records.map((x) => x.record));
  const primary = sum.groups[0] || null;

  return frame(
    ws,
    "Executive Class Briefing",
    "Multilingual Learner Class Data Briefing",
    h(
      "div",
      { class: "pi-stack" },
      h(
        "div",
        { class: "pi-kpis pi-pub-kpis" },
        h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Students"), h("strong", { class: "pi-kpi-value" }, String(sum.total)), h("span", { class: "pi-kpi-note" }, `${sum.total - sum.missing} with official scores`)),
        h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Comparable pairs"), h("strong", { class: "pi-kpi-value" }, String(sum.multi)), h("span", { class: "pi-kpi-note" }, "Same-scale annual pairs")),
        h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Practice volume"), h("strong", { class: "pi-kpi-value" }, String(usage.totalActivities)), h("span", { class: "pi-kpi-note" }, `${usage.activeStudents} active · ${usage.independentShare == null ? "—" : pct(usage.independentShare)} own`)),
        h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Focus alignment"), h("strong", { class: "pi-kpi-value" }, `${usage.alignmentCounts.aligned} of ${sum.total}`), h("span", { class: "pi-kpi-note" }, usage.alignmentCounts.rebalance ? `${usage.alignmentCounts.rebalance} to rebalance` : "Well aligned")),
      ),
      primary
        ? h(
            "section",
            { class: "pi-pub-sec" },
            h(
              "h3",
              {},
              `Primary cohort profile: ${ASSESSMENTS[primary.type].short} ${primary.year}, ${primary.grade == null ? "grade not recorded" : `Grade ${primary.grade}`} (${primary.records.length} students)`,
            ),
            h(
              "p",
              { class: "fine" },
              `${primary.words}. Proficiency levels are grade-specific and are never pooled across grades, versions, or the 2025-26 scale reset.${sum.groups.length > 1 ? ` ${sum.groups.length - 1} other cohort version(s) appear in the Classroom report.` : ""}`,
            ),
            classMedianSpreadSvg(primary),
            levelBandBarSvg(primary),
          )
        : h("p", { class: "pi-note" }, "No official score cohorts on file yet."),
      archetypes.groups.length
        ? h(
            "section",
            { class: "pi-pub-sec" },
            h("h3", {}, "Language profile patterns & instructional bridges"),
            table(
              "Class breakdown by strengths-based profile pattern",
              ["Pattern", "Students", "Instructional bridge"],
              archetypes.groups.map((g) => [g.label, String(g.count), g.move]),
            ),
          )
        : null,
      Object.values(ws.state.groups || {}).length
        ? h(
            "section",
            { class: "pi-pub-sec" },
            h("h3", {}, "Approved temporary groups"),
            h(
              "ul",
              {},
              Object.values(ws.state.groups).map((g) =>
                h("li", {}, `${g.name}: ${g.members.length} student${g.members.length === 1 ? "" : "s"}`),
              ),
            ),
          )
        : null,
      h(
        "p",
        { class: "fine" },
        "Interpretation note: Official WIDA scores are one sample of language on one day and are shown alongside — never combined with — Language Page classroom practice counts. This briefing supports instructional planning and never decides placement or reclassification.",
      ),
      notes(ws, "executive"),
    ),
    recs,
  );
}

/** NEW: Dedicated Usage & Engagement Report (class + per-student alignment). */
function usageReport(ws) {
  const usage = classUsageReport(ws.students, { today: ws.today });
  const recs = ws.students.flatMap((s) => recordsOf(s));
  return frame(
    ws,
    "Usage & Engagement Report",
    "The Language Page Practice & Alignment Report",
    h(
      "div",
      { class: "pi-stack" },
      h(
        "div",
        { class: "pi-kpis pi-pub-kpis" },
        h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Total activities"), h("strong", { class: "pi-kpi-value" }, String(usage.totalActivities))),
        h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Active students"), h("strong", { class: "pi-kpi-value" }, `${usage.activeStudents} of ${usage.totalStudents}`)),
        h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Independent share"), h("strong", { class: "pi-kpi-value" }, usage.independentShare == null ? "—" : pct(usage.independentShare))),
        h("div", { class: "pi-kpi" }, h("span", { class: "pi-kpi-label" }, "Aligned with focus"), h("strong", { class: "pi-kpi-value" }, `${usage.alignmentCounts.aligned} of ${usage.totalStudents}`)),
      ),
      usage.weeks.length
        ? h(
            "section",
            { class: "pi-pub-sec" },
            h("h3", {}, "Weekly practice volume by domain"),
            activityColumns({
              title: "Weekly practice activities by domain",
              weeks: usage.weeks,
              domains: DOMAINS,
            }),
          )
        : null,
      table(
        "Domain practice volume and scaffold independence",
        ["Domain", "Activities", "Independent share", "Avg. with support", "Avg. on own"],
        usage.domainSupport.map((d) => [
          d.domain,
          String(d.count),
          d.independentShare == null ? "—" : pct(d.independentShare),
          pct(d.supportedMean),
          pct(d.independentMean),
        ]),
      ),
      table(
        "Student engagement and WIDA focus alignment",
        ["Student", "Activities", "On own", "WIDA focus domain", "Focus share", "Alignment"],
        usage.rows.map((r) => [
          r.name,
          String(r.total),
          r.independentShare == null ? "—" : pct(r.independentShare),
          r.focus ? `${r.focus.domain} (${fmt1(r.focus.level)})` : "—",
          r.focusShare == null ? "—" : `${Math.round(r.focusShare * 100)}%`,
          r.alignment.label,
        ]),
      ),
      h(
        "p",
        { class: "fine" },
        "Practice activity counts describe engagement on The Language Page. They are kept strictly separate from official WIDA proficiency levels and are never converted into test scores.",
      ),
      notes(ws, "usage"),
    ),
    recs,
  );
}

function studentReport(ws, st) {
  const recs = recordsOf(st);
  const rec = recs.at(-1);
  if (!rec) return h("p", { class: "pi-note" }, "No results on file for this student.");
  const prof = domainProfile(rec);
  const use = usageSummary(st.entries || []);
  return frame(
    ws,
    "Student Language Analysis",
    `Language analysis: ${st.name}`,
    h(
      "div",
      { class: "pi-stack" },
      h(
        "section",
        { class: "pi-pub-sec" },
        h("h3", {}, "Domain proficiency profile"),
        studentDomainBarsSvg(rec),
        h("p", {}, prof.text),
      ),
      scoreTable(rec),
      h(
        "div",
        { class: "pi-pub-comp-strip" },
        COMPOSITES.map((c) => {
          const sc = rec.composites[c];
          return h(
            "div",
            { class: "pi-pub-comp" },
            h("span", { class: "fine" }, COMPOSITE_INFO[c].label),
            h(
              "strong",
              {},
              sc.level != null
                ? `${sc.level.toFixed(1)} ${levelName(sc.level)}`
                : sc.calculatedScale != null
                  ? `Scale ${sc.calculatedScale}*`
                  : "—",
            ),
          );
        }),
      ),
      use.total
        ? h(
            "p",
            { class: "pi-usage-callout" },
            h("strong", {}, "Practice on The Language Page (separate from WIDA scores): "),
            `${use.total} logged activities across ${use.weeks} week${use.weeks === 1 ? "" : "s"} (${pct(use.independentShare)} completed independently). Most practiced: ${use.most || "—"}; least practiced: ${use.least || "—"}.`,
          )
        : null,
      h(
        "section",
        { class: "pi-pub-sec" },
        h("h3", {}, "Instructional priorities"),
        h(
          "ul",
          { class: "pi-pub-priorities" },
          findingsFor(rec).map((f) =>
            h("li", {}, h("strong", {}, `${f.domain}: `), `${f.gather} Then ${f.teach[0].toLowerCase()}`),
          ),
        ),
      ),
      notes(ws, `student:${st.id}`),
    ),
    recs,
  );
}

function growthReport(ws, st) {
  const steps = comparableSteps(st);
  return frame(
    ws,
    "Longitudinal Growth Report",
    `Growth: ${st.name}`,
    h(
      "div",
      { class: "pi-stack" },
      steps.length
        ? steps.map((s) =>
            s.levelsComparable || s.scalesComparable
              ? table(
                  `${assessmentLabel(s.from, ASSESSMENTS)} to ${assessmentLabel(s.to, ASSESSMENTS)}`,
                  ["Score", "Before", "After", "Observed level change", "Scale change", "Beyond error?"],
                  s.rows.map((r) => [
                    r.key,
                    fmt1(r.from.level),
                    fmt1(r.to.level),
                    r.levelChange == null
                      ? "Grade-specific"
                      : `${r.levelChange > 0 ? "+" : ""}${r.levelChange.toFixed(1)}${r.beyondError === false ? " (within error)" : ""}`,
                    r.scaleChange == null ? "—" : `${r.scaleChange > 0 ? "+" : ""}${r.scaleChange}`,
                    r.beyondError == null ? "Not supplied" : r.beyondError ? "Yes" : "No",
                  ]),
                )
              : h(
                  "p",
                  { class: "pi-note" },
                  `${assessmentLabel(s.from, ASSESSMENTS)} to ${assessmentLabel(s.to, ASSESSMENTS)}: ${s.why}`,
                ),
          )
        : h(
            "p",
            {},
            "Fewer than two results of the same assessment are on file, so there is no observed change to report.",
          ),
      h(
        "p",
        { class: "fine" },
        "Changes are observed differences between two reported results. Proficiency levels are grade-specific; across grades on the same scale version, scale scores show growth alongside the 95% combined measurement error.",
      ),
      notes(ws, `growth:${st.id}`),
    ),
    recordsOf(st),
  );
}

function classReport(ws) {
  const sum = classSummary(ws.students);
  const recs = sum.groups.flatMap((g) => g.records.map((x) => x.record));
  return frame(
    ws,
    "Classroom Roster Analysis",
    "Classroom analysis",
    h(
      "div",
      { class: "pi-stack" },
      h(
        "p",
        {},
        `${sum.total} students; ${sum.total - sum.missing} with results; ${sum.multi} with two comparable annual results.`,
      ),
      sum.groups.map((g) =>
        table(
          `${ASSESSMENTS[g.type].short} ${g.year}, ${g.grade == null ? "grade not recorded" : `grade ${g.grade}`}: ${g.words}`,
          ["Student", "Tested grade", ...DOMAINS, "Overall"],
          g.records.map(({ student, record }) => [
            student.name,
            record.grade ?? "—",
            ...DOMAINS.map((d) => fmt1(record.domains[d].level)),
            fmt1(record.composites.Overall.level),
          ]),
        ),
      ),
      Object.values(ws.state.groups || {}).length
        ? h(
            "div",
            {},
            h("h3", {}, "Approved temporary groups"),
            h(
              "ul",
              {},
              Object.values(ws.state.groups).map((g) =>
                h("li", {}, `${g.name}: ${g.members.length} students`),
              ),
            ),
          )
        : null,
      notes(ws, "class"),
    ),
    recs,
  );
}

const FAMILY = {
  en: {
    badge: "Family Conference Summary",
    title: (n) => `How ${n} is growing in English`,
    intro:
      "This test looks at how your child uses English for listening, speaking, reading and writing. These results are one part of your child's learning story.",
    context:
      "The test measures English language development. It does not measure your child's intelligence, potential, or all academic learning. Your home language is a strength. Keep talking, reading and telling stories in the language your family knows best.",
    strong: (d) => `A strength right now: ${d}.`,
    next: (d) => `What we are working on next: ${d}.`,
    goal: "Our goal",
    home: "Ideas for home (optional)",
    ideas: [
      "Talk together every day in the language you know best. Strong talk at home helps English grow.",
      "Ask your child to explain how to do something, step by step.",
      "Read together, or retell a story or a video in your own words.",
    ],
    level: "Level",
    note: "Scores are one piece of information. Teachers also look at your child's work in class.",
    editMessage: "Add a message for the family (optional)",
    messageHint: "This message appears in the report. Keep it appropriate to share with the family.",
    practiceHead: "Practice together on The Language Page (free, no account)",
  },
  es: {
    badge: "Resumen para la familia",
    title: (n) => `Cómo crece ${n} en inglés`,
    intro:
      "Esta prueba observa cómo su hijo o hija usa el inglés para escuchar, hablar, leer y escribir. Estos resultados son una parte de su aprendizaje.",
    context:
      "La prueba mide el desarrollo del inglés. No mide la inteligencia, el potencial ni todo el aprendizaje académico de su hijo o hija. La lengua de su hogar es una fortaleza. Sigan conversando, leyendo y contando historias en la lengua que mejor conoce su familia.",
    strong: (d) => `Una fortaleza ahora: ${d}.`,
    next: (d) => `Lo que vamos a trabajar ahora: ${d}.`,
    goal: "Nuestra meta",
    home: "Ideas para la casa (opcional)",
    ideas: [
      "Conversen todos los días en el idioma que mejor conocen. Hablar mucho en casa ayuda a crecer en inglés.",
      "Pídanle a su hijo o hija que explique cómo hacer algo, paso a paso.",
      "Lean juntos, o vuelvan a contar un cuento o un video con sus propias palabras.",
    ],
    level: "Nivel",
    note: "Los puntajes son solo una parte de la información. Los maestros también miran el trabajo de su hijo o hija en clase.",
    editMessage: "Agregue un mensaje para la familia (opcional)",
    messageHint: "Este mensaje aparecerá en el informe. Escriba algo apropiado para compartir con la familia.",
    practiceHead: "Practiquen juntos en The Language Page (gratis, sin cuenta)",
  },
};
const DOMAIN_ES = {
  Listening: "escuchar",
  Speaking: "hablar",
  Reading: "leer",
  Writing: "escribir",
};
const DOMAIN_ES_CAP = {
  Listening: "Escuchar",
  Speaking: "Hablar",
  Reading: "Leer",
  Writing: "Escribir",
};

function familySingleBlock(ws, st, rec, lang, { showEditor = true } = {}) {
  const T = FAMILY[lang];
  const prof = domainProfile(rec);
  const dn = (d) => (lang === "es" ? DOMAIN_ES[d] : d.toLowerCase());
  const goal = (ws.state.goals[st.id] || []).at(-1);
  const messages = (ws.state.familyMessages ||= {});
  const translated = (messages[st.id] ||= {});
  const message = String(translated[lang] || "");
  const teacherMessage = h(
    "p",
    {
      class: "pi-family-custom-note",
      "data-family-preview": "",
      hidden: !message.trim(),
    },
    message,
  );
  const messageEditor = showEditor
    ? h(
        "label",
        { class: "pi-field no-print" },
        h("span", {}, T.editMessage),
        h("textarea", {
          rows: 3,
          maxlength: "600",
          "data-family-message": "",
          "aria-label": T.editMessage,
          value: message,
          on: {
            input: (event) => {
              const value = event.currentTarget.value.slice(0, 600);
              translated[lang] = value;
              teacherMessage.textContent = value;
              teacherMessage.hidden = !value.trim();
              ws.save();
            },
          },
        }),
        h("small", {}, T.messageHint),
      )
    : null;

  return h(
    "div",
    { lang, class: "pi-stack pi-pub-family-pane" },
    h("p", {}, T.intro),
    h("p", {}, T.context),
    studentDomainBarsSvg(rec, { labels: lang === "es" ? DOMAIN_ES_CAP : null }),
    h(
      "ul",
      { class: "pi-family-levels" },
      DOMAINS.filter((d) => rec.domains[d].level != null).map((d) =>
        h(
          "li",
          {},
          h("strong", {}, `${lang === "es" ? DOMAIN_ES_CAP[d] : d}: `),
          `${T.level} ${fmt1(rec.domains[d].level)}${lang === "en" ? ` (${levelName(rec.domains[d].level)})` : ""}`,
        ),
      ),
    ),
    prof.strength && prof.gap > 0 ? h("p", {}, T.strong(dn(prof.strength))) : null,
    prof.need && prof.gap > 0 ? h("p", {}, T.next(dn(prof.need))) : null,
    goal?.student ? h("p", {}, h("strong", {}, `${T.goal}: `), goal.student) : null,
    h("h3", {}, T.home),
    h(
      "ul",
      {},
      T.ideas.map((x) => h("li", {}, x)),
    ),
    h("h3", {}, T.practiceHead),
    h(
      "ul",
      { class: "pi-family-links" },
      practicePlan(rec, { max: 1 }).map((p) =>
        h(
          "li",
          {},
          h("a", { href: `${location.origin}${p.activities[0].href}` }, p.activities[0].title),
          ` · ${p.domain === "Vocabulary" ? (lang === "es" ? "palabras" : "words") : lang === "es" ? DOMAIN_ES[p.domain] : p.domain.toLowerCase()}`,
        ),
      ),
    ),
    h("p", { class: "fine" }, T.note),
    messageEditor,
    teacherMessage,
    lang === "es"
      ? h(
          "p",
          { class: "fine no-print" },
          "Spanish text is a draft; it has not been reviewed by a native speaker.",
        )
      : null,
  );
}

function familyReport(ws, st) {
  const lang = ws.sub.familyLang || "en";
  const rec = recordsOf(st).at(-1);
  if (!rec) return h("p", { class: "pi-note" }, "No results on file for this student.");

  const body =
    lang === "both"
      ? h(
          "div",
          { class: "pi-bilingual-grid" },
          h("section", {}, h("h3", {}, FAMILY.en.title(st.name)), familySingleBlock(ws, st, rec, "en")),
          h("section", {}, h("h3", { lang: "es" }, FAMILY.es.title(st.name)), familySingleBlock(ws, st, rec, "es", { showEditor: false })),
        )
      : familySingleBlock(ws, st, rec, lang);

  const title =
    lang === "both"
      ? `${FAMILY.en.title(st.name)} / ${FAMILY.es.title(st.name)}`
      : FAMILY[lang].title(st.name);

  return h(
    "div",
    {},
    subnav(
      ws,
      "familyLang",
      [
        ["en", "English"],
        ["es", "Español"],
        ["both", "Bilingual (EN + ES)"],
      ],
      lang,
    ),
    frame(ws, lang === "es" ? FAMILY.es.badge : FAMILY.en.badge, title, body, [rec]),
  );
}

function forecastReport(ws, st) {
  const rows = SERIES_KEYS.map((k) => ws.forecast(st, k, ws.state.targets[k] ?? null));
  const any = rows.some((f) => f.numbers);
  if (!any)
    return h(
      "p",
      { class: "pi-note", "data-forecast-report": "disabled" },
      "No validated model supports a forecast for this student, so no forecast report is produced. The growth and student reports describe what is known.",
    );
  return frame(
    ws,
    "Validated Forecast Report",
    `Forecast: ${st.name}`,
    h(
      "div",
      { class: "pi-stack" },
      table(
        "Validated forecast ranges",
        ["Score", "Year forecast", "Expected", "80% range", "Model", "Held-out error (MAE)"],
        rows
          .filter((f) => f.numbers)
          .map((f) => [
            f.key,
            f.targetYear,
            fmt1(f.numbers.expected),
            `${fmt1(f.numbers.interval80[0])} to ${fmt1(f.numbers.interval80[1])}`,
            f.model?.id || "—",
            f.model?.testMae != null ? f.model.testMae.toFixed(2) : "—",
          ]),
      ),
      h(
        "p",
        {},
        "Assumptions: the next result is the next annual ACCESS administration on the same scale and cut-score version; the model's error on held-out students applies to this student. About one in five results falls outside an 80% range.",
      ),
      h(
        "p",
        {},
        "Limitations: a forecast is not an exit decision or a placement. It cannot see instruction, attendance or test-day conditions.",
      ),
      ws.mode === "demo"
        ? h(
            "p",
            { class: "pi-note" },
            "The model was trained on synthetic data. It shows how the workflow behaves, not how real students will score.",
          )
        : null,
    ),
    recordsOf(st),
  );
}

function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function renderReports(ws) {
  if (!ws.students.length) return emptyState(ws);
  const type = ws.sub.report || "executive";
  const st = ws.student();
  const makers = {
    executive: () => executiveReport(ws),
    usage: () => usageReport(ws),
    student: (x) => studentReport(ws, x),
    growth: (x) => growthReport(ws, x),
    class: () => classReport(ws),
    family: (x) => familyReport(ws, x),
    forecast: (x) => forecastReport(ws, x),
    story: (x) => storyReport(ws, x),
  };
  const isClassWide = type === "class" || type === "executive" || type === "usage";
  const all = BULK.has(type) && ws.sub.reportAll === "all";
  const body = all ? bulkReports(ws, makers[type]) : makers[type](st);
  const rows = (isClassWide ? ws.students : [st]).flatMap((s) =>
    recordsOf(s).map((record) => ({ name: s.name, record })),
  );

  const copySummary = async () => {
    const sum = classSummary(ws.students);
    const usage = classUsageReport(ws.students, { today: ws.today });
    const archetypes = classArchetypes(ws.students);
    const text = buildExecutiveText({ ws, sum, usage, archetypes });
    try {
      await navigator.clipboard.writeText(text);
      ws.announce("Executive briefing copied to clipboard.");
    } catch {
      ws.announce("Clipboard copy was blocked; use Print or Export CSV instead.");
    }
  };

  return h(
    "div",
    { class: "pi-stack" },
    subnav(ws, "report", TYPES, type),
    BULK.has(type)
      ? subnav(
          ws,
          "reportAll",
          [
            ["one", "One student"],
            ["all", "Whole class (one page each)"],
          ],
          ws.sub.reportAll || "one",
        )
      : null,
    isClassWide || all ? null : studentPicker(ws),
    type === "family" && all
      ? subnav(
          ws,
          "familyLang",
          [
            ["en", "English"],
            ["es", "Español"],
            ["both", "Bilingual (EN + ES)"],
          ],
          ws.sub.familyLang || "en",
        )
      : null,
    brandEditor(ws),
    h(
      "div",
      { class: "pi-row pi-pub-actions no-print" },
      h(
        "button",
        {
          type: "button",
          class: "btn",
          "data-print-report": "",
          on: { click: () => (audit("print-report", { type, mode: ws.mode }), window.print()) },
        },
        "Print or save as PDF",
      ),
      h(
        "button",
        {
          type: "button",
          class: "btn ghost",
          "data-csv-report": "",
          on: {
            click: () => {
              audit("export-csv", { type, mode: ws.mode, records: rows.length });
              if (type === "usage") {
                download(
                  `${ws.mode === "demo" ? "synthetic-" : ""}wida-usage-${new Date().toISOString().slice(0, 10)}.csv`,
                  usageToCSV(classUsageReport(ws.students, { today: ws.today })),
                );
              } else {
                download(
                  `${ws.mode === "demo" ? "synthetic-" : ""}wida-${type}-${new Date().toISOString().slice(0, 10)}.csv`,
                  recordsToCSV(rows),
                );
              }
            },
          },
        },
        "Export CSV",
      ),
      type === "executive"
        ? h(
            "button",
            {
              type: "button",
              class: "btn ghost",
              on: { click: copySummary },
            },
            "Copy executive brief",
          )
        : null,
    ),
    body,
  );
}
