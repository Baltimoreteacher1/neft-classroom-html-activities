// Teacher tools on The Language Page: the one list the Teacher Hub "Teacher tools" tab (tools-directory.js) and the
// thelanguagepage.com router (functions/_lib/language-page.js) both read, so what the tab offers and what the host
// serves cannot drift. functions/lp-teacher-tools.test.mjs pins it against the eduwonderlab.com directory.
//
// Each tool has one of two homes:
//   "lp"   the page is served on thelanguagepage.com at /teacher-tools/<slug>/. These tools keep their data in the
//          browser (or build a file), so nothing they need is missing on this host.
//   "edu"  the tool reads class or student records held on eduwonderlab.com, or publishes to families there. It
//          opens on eduwonderlab.com behind the teacher password. Those records and write routes are not mounted on
//          this open host (Joel can change that later; it is a student-records decision, not a code gap).
//
// Left out on purpose (Joel, 2026-12-03): NeftOS Command Center, and the "Browse classroom-ready resources" group
// (Math Section, ESOL Section, Math Workbench, Blood on the River). Later the same day Joel also asked to drop the
// Grade 6 math tools: everything tied to the Reveal Math lessons, MCAP/MSDE math standards, the Math Workbench or
// math practice evidence (27 tools, listed in functions/lp-teacher-tools.test.mjs). A tool goes back in only if it
// is useful without Grade 6 math content.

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

export const EDU_ORIGIN = "https://eduwonderlab.com";

/** slug is the folder under /teacher-tools/; `path` is set only where the tool lives somewhere else. */
const t = (group, slug, home, title, blurb, extra = {}) => ({
  group,
  slug,
  home,
  title,
  blurb,
  path: extra.path || `/teacher-tools/${slug}/`,
  note: extra.note || "",
  keywords: extra.keywords || "",
});

export const TEACHER_TOOLS = [
  // Plan & create
  t(
    "plan",
    "lesson-plan-generator",
    "lp",
    "Lesson Plan Generator",
    "Turn slides, notes or a PDF into a WIDA-aligned lesson plan, an answer-free student handout and a Word file.",
    { keywords: "wida docx handout blueprint" },
  ),
  t(
    "plan",
    "playlist-builder",
    "lp",
    "Assignment & Playlist Builder",
    "Sequence lessons, games and practice into one student assignment or choice board.",
    { keywords: "choice board assignment" },
  ),
  t(
    "plan",
    "study-pack",
    "edu",
    "Study Pack Maker",
    "Paste notes or snap a photo and get an interactive study pack: summary, vocabulary and practice.",
    { path: "/curriculum/study-pack/", keywords: "notes summary vocabulary photo" },
  ),

  // Run the room
  t(
    "teach",
    "live-snapshot",
    "lp",
    "Live Class Snapshot & Auto-Grouper",
    "Sort a class into Support, On-Level and Extension groups from a quick warm-up.",
    { keywords: "groups warm up tiers" },
  ),
  t(
    "teach",
    "launch",
    "lp",
    "Launch Mode",
    "Open a lesson, game or activity in a clean full-screen view for the projector.",
    { keywords: "present projector full screen" },
  ),
  t(
    "teach",
    "room-timer",
    "lp",
    "Classroom Timer",
    "A projector-ready countdown, stopwatch, lesson agenda and station rotation timer that works offline.",
    { keywords: "timer countdown stations rotation agenda do now projector" },
  ),
  t(
    "teach",
    "group-maker",
    "lp",
    "Group & Seating Maker",
    "Make pairs and groups from your class list by WIDA level or home language, set keep-apart rules, and arrange a seating chart to print or project.",
    { keywords: "groups pairs seating chart wida home language partners roster" },
  ),
  t(
    "teach",
    "sentence-frames",
    "lp",
    "Sentence Frame Builder",
    "Pick a language function and WIDA level band, add topic words, and print editable sentence frames and a word bank as strips, desk cards or a poster.",
    { keywords: "sentence frames wida language function scaffold word bank sentence starters esol" },
  ),
  t(
    "data",
    "forecast-engine",
    "lp",
    "Learning Forecast Engine",
    "Import evidence, forecast readiness, form small groups and surface intervention moves.",
    { keywords: "forecast readiness groups import" },
  ),
  t(
    "data",
    "class-dashboard",
    "lp",
    "Class Dashboard",
    "One overview per class: recent scores, participation and flags.",
    { keywords: "overview scores flags" },
  ),
  t(
    "data",
    "participation",
    "lp",
    "Who Have I Heard From?",
    "A running tally of who has shared this week, and a picker that draws only from those who have not.",
    { keywords: "random picker cold call tally" },
  ),
  t(
    "data",
    "intervention-log",
    "lp",
    "Intervention Log",
    "Document Tier 2 and 3 supports and monitor progress against a goal line.",
    { keywords: "mtss rti tier progress monitoring" },
  ),
  t(
    "data",
    "plc-data-prep",
    "lp",
    "PLC Data Prep",
    "Turn one assessment's scores into a data-team protocol with bands and next steps.",
    { keywords: "professional learning community data team" },
  ),
  t(
    "data",
    "response-grader",
    "edu",
    "Open-Response Grader",
    "Paste a class set of written explanations and get rubric scores and student-facing feedback.",
    { keywords: "rubric writing feedback", note: "Uses the grading service on EduWonderLab." },
  ),
  t(
    "family",
    "parent-contact-log",
    "lp",
    "Parent Contact Log",
    "Keep a record of every family contact: method, reason, summary and follow-up.",
    { keywords: "communication log documentation" },
  ),
  t(
    "publish",
    "unit-plan-builder",
    "lp",
    "Unit Plan Builder for Canvas",
    "Fill in a form and download a Canvas-ready file with dated pages and assignments.",
    { keywords: "canvas import unit plan" },
  ),
  t(
    "publish",
    "class-roster",
    "edu",
    "Class Roster Links",
    "Make a lesson link with a name dropdown so submitted names match Canvas.",
    { keywords: "roster names canvas" },
  ),
  t(
    "publish",
    "learning-supports-manager",
    "edu",
    "Learning Supports Manager",
    "Build class lists, then assign each student a WIDA level and accommodations.",
    { keywords: "wida iep accommodations", note: "Student records stay on EduWonderLab." },
  ),
];

export const lpTools = () => TEACHER_TOOLS.filter((x) => x.home === "lp");
export const eduHref = (tool) => `${EDU_ORIGIN}${tool.path}`;
/** Where a tool opens from the Language Page: here for "lp" tools, eduwonderlab.com for the rest. */
export const toolHref = (tool) => (tool.home === "lp" ? tool.path : eduHref(tool));

/** The exact folders thelanguagepage.com serves under /teacher-tools/. Nothing else under that path is served. */
export const LP_TOOL_SLUGS = lpTools().map((x) => x.slug);

/** Files outside a tool's own folder that an "lp" tool links to, served as exact paths only. */
export const LP_TOOL_FILES = ["/teacher-tools/assets/unit-plan-template.xlsx"];

/** True for /teacher-tools/<slug> (with or without trailing path) when <slug> is an "lp" tool, or an allowed file. */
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
