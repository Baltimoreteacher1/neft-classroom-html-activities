// Teacher tools on The Language Page: the one list the Teacher Hub "Teacher tools" tab (tools-directory.js) and the
// thelanguagepage.com router (functions/_lib/language-page.js) both read, so what the tab offers and what the host
// serves cannot drift. tools/teacher-tools-catalog.test.mjs pins it against the eduwonderlab.com directory.
//
// Each tool has one of two homes:
//   "lp"   the page is served on thelanguagepage.com at /teacher-tools/<slug>/. These tools keep their data in the
//          browser (or build a file), so nothing they need is missing on this host.
//   "edu"  the tool reads class or student records held on eduwonderlab.com, or publishes to families there. It
//          opens on eduwonderlab.com behind the teacher password. Those records and write routes are not mounted on
//          this open host (Joel can change that later; it is a student-records decision, not a code gap).
//
// Left out on purpose (Joel, 2026-12-03): NeftOS Command Center, and the "Browse classroom-ready resources" group
// (Math Section, ESOL Section, Math Workbench, Blood on the River).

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
    "tiered-differentiation-builder",
    "lp",
    "Tiered Differentiation Builder",
    "Build three-tier task cards and graphic organizers for one task in a few clicks.",
    { keywords: "small group scaffold organizer" },
  ),
  t(
    "plan",
    "standards-shift-studio",
    "lp",
    "Standards Shift Studio",
    "When standards or pacing change, see which lessons and resources the change touches.",
    { keywords: "msde pacing scope sequence" },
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
    "sub-plans",
    "lp",
    "Sub Plans",
    "Build a substitute-ready absence packet: pick each period's lesson and the packet fills in.",
    { keywords: "substitute absence packet" },
  ),
  t(
    "plan",
    "do-now-generator",
    "edu",
    "Do Now & Warm-up Generator",
    "Build a standards-aligned warm-up or bell ringer, with spiral review pulled from earlier lessons.",
    { keywords: "bell ringer warm up spiral", note: "Posts to the Class Board on EduWonderLab." },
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
    "lesson-materials",
    "lp",
    "Teacher Materials by Lesson",
    "Pick a lesson for its teaching notes, editable files and publisher documents.",
    { keywords: "notes files answer keys" },
  ),
  t(
    "teach",
    "activity-guides",
    "lp",
    "Teacher Activity Guides",
    "Short facilitation notes for each activity: how to launch it and what to watch for.",
    { keywords: "facilitation notes" },
  ),
  t(
    "teach",
    "intervention-radar",
    "edu",
    "Intervention Radar",
    "Who is stuck right now, and on what: live struggle, misconception and low-score signals.",
    { keywords: "struggle live", note: "Reads class records on EduWonderLab (teacher key)." },
  ),
  t(
    "teach",
    "class-board",
    "edu",
    "The Class Board",
    "A live daily board students see and you edit: targets, groups, vocabulary and links.",
    { path: "/math/student-board/", keywords: "projector board targets" },
  ),

  // Read the evidence
  t(
    "data",
    "class-pulse",
    "lp",
    "Class Pulse",
    "Turn anonymous practice codes into a pull list, a misconception heat map and a printable hinge question.",
    { keywords: "hinge heat map pull list" },
  ),
  t(
    "data",
    "resource-finder",
    "lp",
    "Resource Finder",
    "Pick a standard and see every resource built for it.",
    { keywords: "standard search" },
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
    "data",
    "insight-brief",
    "edu",
    "Insight Brief",
    "One click turns live lesson work into a class brief with priority actions.",
    { keywords: "dashboard brief" },
  ),
  t(
    "data",
    "evidence-groups",
    "edu",
    "Groups from Evidence",
    "Small groups built from the errors students actually made.",
    { keywords: "misconception groups" },
  ),
  t(
    "data",
    "tomorrow-groups",
    "edu",
    "Tomorrow's Groups",
    "For the next lesson: who to pull into small group or catch-up, and what to say.",
    { keywords: "small group catch up" },
  ),
  t(
    "data",
    "mastery",
    "edu",
    "Mastery Dashboard",
    "Per-student mastery from the interactive lessons: attempts, accuracy and hints.",
    { keywords: "accuracy attempts hints" },
  ),
  t(
    "data",
    "small-group-rotation",
    "edu",
    "Small-Group Rotation Console",
    "Launch the right variant for each group from one place.",
    { keywords: "rotation stations" },
  ),
  t(
    "data",
    "misconception-heatmap",
    "edu",
    "Misconception Heatmap",
    "Which lessons students are missing most, and which misconceptions drive it.",
    { keywords: "errors heat map" },
  ),
  t(
    "data",
    "workbench-impact",
    "edu",
    "Workbench Impact",
    "How the Math Workbench is landing: hand-ins, students and per-section use.",
    { keywords: "usage workbench" },
  ),
  t(
    "data",
    "family-engagement",
    "edu",
    "Family Engagement",
    "Which practice routes families pick and which tabs they finish, by week.",
    { keywords: "families usage language device" },
  ),
  t(
    "data",
    "growth-tracker",
    "edu",
    "Student Growth Tracker",
    "Mastery, growth trend, projection and risk for each student from completed work.",
    { path: "/math/student-tracker/", keywords: "growth risk projection" },
  ),
  t(
    "data",
    "data-studio",
    "edu",
    "Data Studio (math)",
    "Build charts, sort spreadsheet-style data and compare groups. The Language Page has its own Class data view under WIDA data.",
    { path: "/math/statistics/data-studio/", keywords: "charts statistics spreadsheet" },
  ),
  t(
    "data",
    "standards-heatmap",
    "edu",
    "Standards Heatmap",
    "A color grid of strengths and gaps across the standards.",
    { keywords: "mcap grid gaps" },
  ),
  t(
    "data",
    "curriculum-dashboard",
    "edu",
    "Curriculum Progress",
    "Track pacing and completion across units and lessons.",
    { keywords: "pacing completion" },
  ),
  t(
    "data",
    "gradebook",
    "edu",
    "Gradebook & Save Codes",
    "Look up a student's save code, see finished work and record grades.",
    { keywords: "grades codes scores" },
  ),
  t(
    "data",
    "parent-updates",
    "edu",
    "Parent Updates",
    "Turn gradebook data into bilingual (English and Spanish) family progress notes.",
    { keywords: "bilingual spanish notes" },
  ),

  // Families
  t(
    "family",
    "parent-contact-log",
    "lp",
    "Parent Contact Log",
    "Keep a record of every family contact: method, reason, summary and follow-up.",
    { keywords: "communication log documentation" },
  ),
  t(
    "family",
    "family-connections",
    "edu",
    "Family Connections",
    "Post the week, edit family homework, preview and publish for families.",
    {
      path: "/curriculum/family-connections/teacher/",
      keywords: "homework publish weekly",
      note: "Publishing stays behind the teacher password on EduWonderLab.",
    },
  ),

  // Canvas & publishing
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
    "post-forms",
    "lp",
    "Post to Google Forms",
    "Push a quiz into Google Forms: post a new form or edit an existing one.",
    { keywords: "quiz forms google" },
  ),
  t(
    "publish",
    "canvas-console",
    "edu",
    "Canvas Console",
    "The front door for Canvas: SCORM packages, quiz and cartridge builders, and grade sync.",
    { keywords: "scorm lti cartridge" },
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
