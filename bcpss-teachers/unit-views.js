// BCPSS Teachers: the one list of what a unit page offers, and where each piece lives.
//
// A unit has six tabs. A tab holds one or more views; a tab with more than one shows them as a
// short row underneath. View ids are the `tab=` value in the URL, so links teachers already saved
// keep opening the same content. `section` and `family` pick one part of a shared panel.

export const UNIT_TABS = [
  {
    id: "studio",
    label: "Lessons and activities",
    views: [
      { id: "studio", label: "One lesson", panel: "studio", section: "activities" },
      { id: "lessons", label: "List of all lessons", panel: "studio", section: "lessons" },
    ],
  },
  {
    id: "vocab",
    label: "Words",
    views: [
      { id: "vocab", label: "Picture word cards", panel: "vocab" },
      { id: "reading", label: "Short reading with the words", panel: "reading" },
    ],
  },
  { id: "writing", label: "Writing", views: [{ id: "writing", label: "Writing", panel: "studio", section: "writing" }] },
  {
    id: "plan",
    label: "Plan",
    views: [
      { id: "overview", label: "Unit overview", panel: "overview" },
      { id: "plan", label: "Plan a lesson", panel: "plan" },
      { id: "routines", label: "Class routines", panel: "studio", section: "routines" },
      { id: "tools", label: "Sub plan and charts", panel: "studio", section: "tools" },
      { id: "deconstruct", label: "Break down a text", panel: "family", family: "deconstruct" },
      { id: "evidence", label: "What to look for", panel: "family", family: "evidence" },
    ],
  },
  {
    id: "print",
    label: "Print and make",
    views: [
      { id: "print", label: "Ready to print", panel: "studio", section: "resources" },
      { id: "create", label: "Make your own", panel: "create" },
    ],
  },
  {
    id: "family",
    label: "Families",
    views: [
      { id: "family", label: "Family guide and text messages", panel: "family", family: "bridge" },
      { id: "dinner", label: "Dinner-table questions", panel: "studio", section: "dinner-prompts" },
    ],
  },
];

export const DEFAULT_VIEW = "studio";
export const PANELS = ["studio", "plan", "overview", "vocab", "reading", "create", "family"];

const VIEWS = new Map(UNIT_TABS.flatMap((tab) => tab.views.map((view) => [view.id, { ...view, tab }])));

// Names used by older bookmarks, shared links and the planning tools.
const ALIASES = {
  connections: "overview",
  understand: "overview",
  activities: "studio",
  esol: "studio",
  labs: "studio",
  printables: "print",
  vocabulary: "vocab",
  creator: "create",
};

/** The view for any `tab=` value, past or present. Unknown values open the lesson picker. */
export function resolveView(name) {
  const key = String(name || "").toLowerCase();
  return VIEWS.get(ALIASES[key] || key) || VIEWS.get(DEFAULT_VIEW);
}

/** Tabs with only the views this unit can fill. `missing` is a Set of view ids with nothing to show. */
export function availableTabs(missing = new Set()) {
  return UNIT_TABS.map((tab) => ({ ...tab, views: tab.views.filter((v) => !missing.has(v.id)) })).filter(
    (tab) => tab.views.length,
  );
}
