// Teacher tools on The Language Page: the one list the Teacher Hub "Teacher tools" tab (tools-directory.js) and the
// thelanguagepage.com router (functions/_lib/language-page.js) both read, so what the tab offers and what the host
// serves cannot drift. Every tool here is served on thelanguagepage.com at /teacher-tools/<slug>/ and keeps its data
// in the browser (or builds a file), so nothing a tool needs is missing on this host.
//
// Left out on purpose (Joel, 2026-12-03/04): NeftOS Command Center, the "Browse classroom-ready resources" group,
// every Grade 6 math tool (27 tools, listed in functions/lp-teacher-tools.test.mjs), and every tool that needs class
// or student records held on another site (Study Pack Maker, Open-Response Grader, Class Roster Links, Learning
// Supports Manager). The tab never links off thelanguagepage.com.

export const TOOL_GROUPS = [
  {
    id: "plan",
    label: "Plan & create",
    lead: "Turn ideas, slides and notes into lessons and work.",
  },
  {
    id: "teach",
    label: "Run the room",
    lead: "Tools you open while students are in front of you.",
  },
  {
    id: "data",
    label: "Read the evidence",
    lead: "See what students did and decide the next move.",
  },
  { id: "family", label: "Families", lead: "Keep a record and keep families in the loop." },
  { id: "publish", label: "Canvas & publishing", lead: "Send work out to students." },
];

/** "What do you need to do?" shortcuts on the Teacher tools tab: a plain task, and the tool that does it. */
export const TASK_STARTERS = [
  { label: "Plan a lesson", slug: "lesson-plan-generator" },
  { label: "Sort groups from a quick check", slug: "live-snapshot" },
  { label: "Pick who talks next", slug: "participation" },
  { label: "Write sentence frames", slug: "sentence-frames" },
  { label: "Make groups or a seating chart", slug: "group-maker" },
  { label: "Time an activity", slug: "room-timer" },
  { label: "Log a family contact", slug: "parent-contact-log" },
  { label: "Track a student's progress", slug: "intervention-log" },
  { label: "Prepare for a data meeting", slug: "plc-data-prep" },
];

/** slug is the folder under /teacher-tools/. */
const t = (group, slug, title, blurb, extra = {}) => ({
  group,
  slug,
  title,
  blurb,
  path: `/teacher-tools/${slug}/`,
  keywords: extra.keywords || "",
});

export const TEACHER_TOOLS = [
  // Plan & create
  t(
    "plan",
    "lesson-plan-generator",
    "Lesson Plan Generator",
    "Turn slides, notes or a PDF into a WIDA-aligned lesson plan, an answer-free student handout and a Word file.",
    { keywords: "wida docx handout blueprint" },
  ),
  t(
    "plan",
    "playlist-builder",
    "Assignment & Playlist Builder",
    "Sequence lessons, games and practice into one student assignment or choice board.",
    { keywords: "choice board assignment" },
  ),

  // Run the room
  t(
    "teach",
    "live-snapshot",
    "Live Class Snapshot & Auto-Grouper",
    "Sort a class into Support, On-Level and Extension groups from a quick warm-up.",
    { keywords: "groups warm up tiers" },
  ),
  t(
    "teach",
    "launch",
    "Launch Mode",
    "Open a lesson, game or activity in a clean full-screen view for the projector.",
    { keywords: "present projector full screen" },
  ),
  t(
    "teach",
    "room-timer",
    "Classroom Timer",
    "A projector-ready countdown, stopwatch, lesson agenda and station rotation timer that works offline.",
    { keywords: "timer countdown stations rotation agenda do now projector" },
  ),
  t(
    "teach",
    "group-maker",
    "Group & Seating Maker",
    "Make pairs and groups from your class list by WIDA level or home language, set keep-apart rules, and arrange a seating chart to print or project.",
    { keywords: "groups pairs seating chart wida home language partners roster" },
  ),
  t(
    "teach",
    "sentence-frames",
    "Sentence Frame Builder",
    "Pick a language function and WIDA level band, add topic words, and print editable sentence frames and a word bank as strips, desk cards or a poster.",
    { keywords: "sentence frames wida language function scaffold word bank sentence starters esol" },
  ),
  t(
    "data",
    "forecast-engine",
    "Learning Forecast Engine",
    "Import evidence, forecast readiness, form small groups and surface intervention moves.",
    { keywords: "forecast readiness groups import" },
  ),
  t(
    "data",
    "class-dashboard",
    "Class Dashboard",
    "One overview per class: recent scores, participation and flags.",
    { keywords: "overview scores flags" },
  ),
  t(
    "data",
    "participation",
    "Who Have I Heard From?",
    "A running tally of who has shared this week, and a picker that draws only from those who have not.",
    { keywords: "random picker cold call tally" },
  ),
  t(
    "data",
    "intervention-log",
    "Intervention Log",
    "Document Tier 2 and 3 supports and monitor progress against a goal line.",
    { keywords: "mtss rti tier progress monitoring" },
  ),
  t(
    "data",
    "plc-data-prep",
    "PLC Data Prep",
    "Turn one assessment's scores into a data-team protocol with bands and next steps.",
    { keywords: "professional learning community data team" },
  ),
  t(
    "family",
    "parent-contact-log",
    "Parent Contact Log",
    "Keep a record of every family contact: method, reason, summary and follow-up.",
    { keywords: "communication log documentation" },
  ),
  t(
    "publish",
    "unit-plan-builder",
    "Unit Plan Builder for Canvas",
    "Fill in a form and download a Canvas-ready file with dated pages and assignments.",
    { keywords: "canvas import unit plan" },
  ),
];

/** The exact folders thelanguagepage.com serves under /teacher-tools/. Nothing else under that path is served. */
export const LP_TOOL_SLUGS = TEACHER_TOOLS.map((x) => x.slug);

/** Files outside a tool's own folder that a catalog tool links to, served as exact paths only. */
export const LP_TOOL_FILES = ["/teacher-tools/assets/unit-plan-template.xlsx"];

/** True for /teacher-tools/<slug> (with or without trailing path) when <slug> is a catalog tool, or an allowed file. */
export function isLpToolPath(pathname) {
  const lower = pathname.toLowerCase();
  if (LP_TOOL_FILES.includes(lower)) return true;
  const m = /^\/teacher-tools\/([a-z0-9-]+)(?:\/|$)/.exec(lower);
  return Boolean(m) && LP_TOOL_SLUGS.includes(m[1]);
}

/** The catalog entry whose page this path is, or null. */
export const toolForPath = (pathname) => {
  const lower = pathname.toLowerCase();
  return TEACHER_TOOLS.find((x) => lower === x.path.toLowerCase() || lower.startsWith(x.path.toLowerCase())) || null;
};
