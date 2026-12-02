// Class data: flexible instructional groups from each student's average, with a suggested teacher move.
import { buildGroups, pct, round, studentSummaries, suggestMove } from "./cd-core.js";
import { emptyClassData, filterBar, noMatch } from "./cd-ui.js";
import { h, table } from "./dom.js";
import { sectionHead } from "./view-common.js";

const GROUPS = [
  ["urgent", "Intensive", "Intensive Reteach", "Students need immediate small-group support with modeling, vocabulary/visual support, and quick checks."],
  ["strategic", "Guided Practice", "Guided Practice", "Students are near target but need structured practice and feedback."],
  ["monitor", "Monitor", "On Track / Monitor", "Students are meeting the target; keep checking for retention and precision."],
  ["extension", "Extension", "Extension", "Students are ready for challenge tasks, explanation prompts, or peer-coaching roles."],
];

const groupText = (groups) =>
  ["Instructional Groups", ...GROUPS.map(([key, short]) => `${short}: ${groups[key].map((s) => s.student).join(", ") || "None"}`)].join("\n");

/** Copy to the clipboard; if the browser refuses, show the text in a box the teacher can select. */
function copyGroups(ws, groups, spot) {
  const text = groupText(groups);
  const fallback = () => {
    spot.replaceChildren(h("label", { for: "cd-group-text" }, "Select and copy this text"), h("textarea", { id: "cd-group-text", readonly: true, rows: 6 }, text));
    document.getElementById("cd-group-text")?.select();
  };
  if (!navigator.clipboard?.writeText) return fallback();
  navigator.clipboard.writeText(text).then(() => ws.announce("Groups copied."), fallback);
}

export function renderClassGroups(ws) {
  if (!ws.cdRecords().length) return emptyClassData(ws);
  const data = ws.cdData();
  const target = Number(ws.cd.filters.target);
  const head = [sectionHead("Instructional groups", "Flexible, data-informed grouping suggestions. Groups are meant for planning, not permanent labels."), filterBar(ws)];
  if (!data.length) return h("div", { class: "pi-stack cd-view" }, ...head, noMatch(ws));
  const summaries = studentSummaries(data);
  const groups = buildGroups(summaries, target);
  const bandOf = (s) => GROUPS.find(([key]) => groups[key].includes(s))[1];
  const spot = h("div", { class: "cd-copyspot", "aria-live": "polite" });
  return h(
    "div",
    { class: "pi-stack cd-view" },
    ...head,
    h(
      "section",
      { class: "pi-card" },
      h(
        "div",
        { class: "pi-card-head" },
        h("h3", {}, "Groups"),
        h("button", { type: "button", class: "btn small", "data-cd-copy": "", on: { click: () => copyGroups(ws, groups, spot) } }, "Copy groups"),
      ),
      spot,
      h(
        "div",
        { class: "cd-groupgrid" },
        GROUPS.map(([key, , title, note]) =>
          h(
            "article",
            { class: `cd-group is-${key}`, "data-group": key, "aria-labelledby": `cd-g-${key}` },
            h("h4", { id: `cd-g-${key}` }, `${title} (${groups[key].length})`),
            h("p", { class: "cd-hint" }, note),
            groups[key].length
              ? h("ul", { class: "cd-chips" }, groups[key].map((s) => h("li", {}, `${s.student} · ${pct(s.avg, 0)}`)))
              : h("p", { class: "cd-hint" }, "No students in this group right now."),
          ),
        ),
      ),
    ),
    h(
      "section",
      { class: "pi-card" },
      h("h3", {}, "Group planning table"),
      h("p", { class: "cd-hint" }, "Average, growth, and suggested next move by student."),
      table(
        "Group planning table",
        ["Student", "Average", "Growth", "Current band", "Suggested teacher move"],
        summaries.map((s) => [s.student, pct(s.avg, 1), Number.isFinite(s.growth) ? `${round(s.growth, 1)} pts` : "—", bandOf(s), suggestMove(s, target)]),
      ),
    ),
  );
}
