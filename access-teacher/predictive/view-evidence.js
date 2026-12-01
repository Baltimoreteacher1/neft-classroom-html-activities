// Classroom Evidence: quick collection, timelines, cycle comparison and reminders. Classroom evidence is
// kept apart from official ACCESS scores everywhere in this view.
import { h } from "./dom.js";
import { applyDemoEvidence } from "./evidence-demo.js";
import { asIso } from "./evidence.js";
import { sectionHead, subnav } from "./view-common.js";
import { renderQuickAdd } from "./view-evidence-add.js";
import { commit } from "./view-evidence-common.js";
import { renderCycles, renderReminders } from "./view-evidence-plan.js";
import { renderTimeline } from "./view-evidence-timeline.js";

const SECTIONS = [
  ["quick", "Quick add"],
  ["timeline", "Timeline"],
  ["cycles", "Cycles"],
  ["reminders", "Reminders"],
];
const RENDER = { quick: renderQuickAdd, timeline: renderTimeline, cycles: renderCycles, reminders: renderReminders };

export function renderEvidence(ws) {
  ws.sub ||= {};
  const current = RENDER[ws.sub.evidence] ? ws.sub.evidence : "quick";
  const demoButton =
    ws.mode === "demo"
      ? h("button", { type: "button", class: "btn", "data-testid": "ev-demo", on: { click: () => {
            const { state, added } = applyDemoEvidence(ws.state, ws.students, asIso(ws.today));
            commit(ws, state);
            ws.announce(added ? `Sample evidence added for ${added} students.` : "Every student already has evidence; nothing was added.");
            ws.rerender();
          } } }, "Add sample evidence")
      : null;
  if (!ws.students.length)
    return h("div", { class: "pi-empty" }, h("h2", {}, "No students yet"), h("p", {}, "Add students in the Teacher Hub, or open the Sample class to try classroom evidence."));
  if (!ws.selected) ws.selected = ws.students[0].id;
  return h(
    "div",
    { class: "ev-root" },
    sectionHead("Classroom evidence", "Short classroom measures you collect yourself, kept separate from ACCESS and other official scores.", demoButton),
    h("p", { class: "pi-banner" }, "Classroom rubric scores are not ACCESS scores and are never converted to a level or combined with one. They are classroom indicators, not WIDA rubrics. Anything you do not record shows as missing, not as zero."),
    subnav(ws, "evidence", SECTIONS, current),
    RENDER[current](ws),
  );
}
