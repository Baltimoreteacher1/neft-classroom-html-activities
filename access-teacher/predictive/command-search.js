// Pure local search & quick-action matcher for the WIDA Data Studio Quick Jump palette (no DOM).
// Runs 100% in memory; never logs names or puts them in URLs.
import { recordsOf } from "./records.js";

export const PORTAL_DESTINATIONS = Object.freeze([
  { id: "today", title: "Today", group: "Overview", keywords: "actions priorities home dashboard start" },
  { id: "glance", title: "Class at a glance", group: "Overview", keywords: "heatmap table roster levels filter sort" },
  { id: "overview", title: "Student overview", group: "Overview", keywords: "gauge tiles composites outlook practice" },
  { id: "usage", title: "Usage & practice", group: "Overview", keywords: "engagement activity weekly independence alignment ledger" },
  { id: "ask", title: "Ask the data", group: "Overview", keywords: "query search question plain english spanish filter" },
  { id: "students", title: "Student profiles", group: "Students", keywords: "profile goals conference student view ladder" },
  { id: "evidence", title: "Classroom evidence", group: "Students", keywords: "observations rubrics work samples reminders" },
  { id: "growth", title: "Growth", group: "Growth", keywords: "longitudinal scale change margin error sem" },
  { id: "cohorts", title: "Cohort & domain lab", group: "Growth", keywords: "archetypes velocity exit threshold compare students" },
  { id: "forecasts", title: "Forecasts & scenarios", group: "Growth", keywords: "model concordance scenario targets probability" },
  { id: "charts", title: "Charts", group: "Growth", keywords: "distribution box plot small multiples fan chart" },
  { id: "analysis", title: "Statistical lab", group: "Growth", keywords: "sign test median confidence interval cohort stats" },
  { id: "lab", title: "Deeper tools", group: "Growth", keywords: "clustering correlation outliers permutation" },
  { id: "cd-overview", title: "Class data overview", group: "Class data", keywords: "standards assessment classroom scores" },
  { id: "cd-analyses", title: "Class data analyses", group: "Class data", keywords: "standards reteach priority" },
  { id: "classroom", title: "Classroom insights", group: "Planning", keywords: "live class groups bottleneck distributions" },
  { id: "groups", title: "Flexible groups", group: "Planning", keywords: "small groups propose approve" },
  { id: "planner", title: "Instructional planner", group: "Planning", keywords: "language objectives supports scaffolds" },
  { id: "act", title: "Act and assign", group: "Planning", keywords: "assignments practice bank" },
  { id: "plans", title: "Cycle plans", group: "Planning", keywords: "cycles review dates" },
  { id: "documents", title: "Document studio", group: "Documents", keywords: "docx word pdf excel meeting family templates" },
  { id: "reports", title: "Reports", group: "Documents", keywords: "executive brief usage report bilingual family print csv" },
  { id: "toolkit", title: "Toolkit", group: "Documents", keywords: "glossary levels goal form conference sheet" },
  { id: "data", title: "Import scores", group: "Setup", keywords: "csv xlsx pdf upload manual entry" },
  { id: "methods", title: "Methods and sources", group: "Setup", keywords: "wida sources comparability sem rules" },
  { id: "settings", title: "Data and privacy", group: "Setup", keywords: "backup restore session only delete" },
]);

export const QUICK_WORKFLOWS = Object.freeze([
  {
    id: "wf-exec-brief",
    title: "Open Executive Class Briefing",
    subtitle: "Print-ready leadership & PLC data summary with charts",
    tab: "reports",
    sub: { report: "executive" },
    keywords: "executive briefing principal plc report pdf print",
  },
  {
    id: "wf-usage",
    title: "Check Practice-to-WIDA Alignment",
    subtitle: "See who is practicing their lowest domain and independence share",
    tab: "usage",
    keywords: "usage practice engagement alignment independence",
  },
  {
    id: "wf-family-bilingual",
    title: "Prepare Bilingual Family Summary (EN + ES)",
    subtitle: "Strengths-first conference report with visual domain bars",
    tab: "reports",
    sub: { report: "family", familyLang: "both" },
    keywords: "family bilingual spanish conference report parent",
  },
  {
    id: "wf-cohorts",
    title: "Explore Profile Archetypes & Exit Distance",
    subtitle: "Group by domain balance, scale velocity, or state target distance",
    tab: "cohorts",
    keywords: "archetypes cohort exit reclassification compare students",
  },
  {
    id: "wf-import",
    title: "Import ACCESS or MODEL Score File",
    subtitle: "Upload CSV, Excel, PDF text, or type scores by hand",
    tab: "data",
    keywords: "import upload csv excel manual scores",
  },
]);

function scoreMatch(needle, haystack) {
  if (!needle) return 1;
  const q = needle.toLowerCase();
  const h = haystack.toLowerCase();
  if (h === q) return 100;
  if (h.startsWith(q)) return 80;
  const words = q.split(/\s+/).filter(Boolean);
  if (words.every((w) => h.includes(w))) {
    return words.length > 1 ? 65 : 55;
  }
  return 0;
}

/** Return grouped, ranked Quick Jump items matching `query`. */
export function searchStudio(query, students = []) {
  const q = String(query || "").trim();
  const items = [];

  for (const wf of QUICK_WORKFLOWS) {
    const sc = scoreMatch(q, `${wf.title} ${wf.subtitle} ${wf.keywords}`);
    if (sc > 0) items.push({ kind: "workflow", score: sc + (q ? 0 : 10), ...wf });
  }

  for (const st of students) {
    const rec = recordsOf(st).at(-1);
    const ov = rec?.composites.Overall?.level;
    const grade = rec?.grade != null ? `Grade ${rec.grade}` : "";
    const sc = scoreMatch(q, `${st.name} ${grade}`);
    if (sc > 0 && (q || items.length < 18)) {
      items.push({
        kind: "student",
        score: sc + (q ? 15 : 0),
        id: `student:${st.id}`,
        studentId: st.id,
        title: st.name,
        subtitle: [grade, ov != null ? `Overall ${ov.toFixed(1)}` : "No score"].filter(Boolean).join(" · "),
        group: "Students",
      });
    }
  }

  for (const dest of PORTAL_DESTINATIONS) {
    const sc = scoreMatch(q, `${dest.title} ${dest.group} ${dest.keywords}`);
    if (sc > 0) {
      items.push({
        kind: "section",
        score: sc,
        id: `section:${dest.id}`,
        tab: dest.id,
        title: dest.title,
        subtitle: dest.group,
        group: dest.group,
      });
    }
  }

  items.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  if (!q) {
    // Default view when palette opens: top 5 workflows, first 6 students, top 6 destinations.
    return [
      ...items.filter((i) => i.kind === "workflow").slice(0, 5),
      ...items.filter((i) => i.kind === "student").slice(0, 6),
      ...items.filter((i) => i.kind === "section").slice(0, 6),
    ];
  }
  return items.slice(0, 18);
}
