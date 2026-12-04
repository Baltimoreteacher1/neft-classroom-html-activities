// Turns the builder's form data into the Canvas-deploy file: Setup key,value rows, one blank line, then the Plan
// table. This is the format described in the canvas-deploy skill's unit-plan-format.md and matches the columns of
// /teacher-tools/assets/Unit-Plan-Template.xlsx. Do not change the layout without changing that skill.

export const SETUP_KEYS = [
  "course_url",
  "module_name",
  "module_unlock",
  "default_release_time",
  "default_due_time",
  "publish",
  "notify",
];
export const PLAN_HEADERS = [
  "order",
  "date",
  "type",
  "title",
  "body",
  "links",
  "points",
  "available_from",
  "due",
  "until",
  "module",
  "notes",
];

/** A lesson with neither a title nor a date is an empty block and is left out of the file. */
export const usableLessons = (lessons) => lessons.filter((l) => l.title || l.date);

/**
 * Plan rows in order: the module, then for each lesson an optional announcement, the page, the exit ticket
 * (only when points are given), and any extra assignments (only when they have a title).
 */
export function buildPlan(setup, lessons) {
  const rows = [];
  let order = 1;
  const firstDate = lessons.find((l) => l.date)?.date || "";
  rows.push({
    order: order++,
    date: setup.module_unlock || firstDate,
    type: "Module",
    title: setup.module_name,
  });
  for (const l of usableLessons(lessons)) {
    if (l.announce) {
      rows.push({
        order: order++,
        date: l.date,
        type: "Announcement",
        title: `Today: ${l.title || setup.module_name}`,
        body: l.announce,
      });
    }
    rows.push({
      order: order++,
      date: l.date,
      type: "Page",
      title: l.title,
      body: l.body,
      links: l.links,
    });
    if (l.points) {
      rows.push({
        order: order++,
        date: l.date,
        type: "Assignment",
        title: `${l.title} — Exit Ticket`,
        body: l.body,
        points: l.points,
      });
    }
    for (const x of l.extras || []) {
      if (!x.title) continue;
      rows.push({
        order: order++,
        date: l.date,
        type: "Assignment",
        title: x.title,
        body: x.body || l.body,
        points: x.points,
      });
    }
  }
  return rows;
}

export function csvCell(v) {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(setup, planRows) {
  const lines = SETUP_KEYS.map((k) => `${csvCell(k)},${csvCell(setup[k])}`);
  lines.push(""); // the blank line separates Setup from Plan
  lines.push(PLAN_HEADERS.join(","));
  for (const r of planRows) lines.push(PLAN_HEADERS.map((h) => csvCell(r[h])).join(","));
  return lines.join("\r\n");
}

export function fileName(name) {
  const slug = (name || "unit-plan")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `Unit-Plan-${slug || "unit"}.csv`;
}
