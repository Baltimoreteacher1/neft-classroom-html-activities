// A teacher reviews the suggestion, then opens or shares a link containing pedagogical choices only.
import { copyText } from "../../access-practice-lab/src/util.js";
import { h } from "./dom.js";
import { studentPicker } from "./view-common.js";
import { recommendSequence, sequenceLink, SEQUENCE_BANDS, SEQUENCE_DOMAINS, SEQUENCE_SUPPORTS, SEQUENCE_UNITS } from "./sequence-recommendation.js";

let panelSeq = 0;
const field = (id, label, choices, value, change) => h("div", { class: "pi-field" },
  h("label", { for: id }, label),
  h("select", { id, on: { change: (event) => change(event.target.value) } }, choices.map(([key, text]) => h("option", { value: key, selected: key === String(value) }, text))),
);
export function learningPathPanel(ws, student = ws.student(), { picker = false } = {}) {
  if (!student) return null;
  let advice = recommendSequence({ student, state: ws.state, today: ws.today || new Date() });
  const selection = { band: advice.band, focus: advice.focus, support: advice.support, unit: advice.unit, week: advice.week };
  const id = `piLearningPath${++panelSeq}`;
  const status = h("p", { class: "fine", role: "status", "aria-live": "polite", "data-sequence-copy-status": "" });
  const teacherLink = h("a", { class: "btn btn-primary", href: sequenceLink(selection), "data-sequence-open": "" }, "Open recommended path");
  const studentLink = h("a", { class: "btn", href: sequenceLink(selection, "student"), "data-sequence-student": "" }, "Preview student path");
  const familyLink = h("a", { class: "btn", href: sequenceLink(selection, "family"), "data-sequence-family": "" }, "Preview family path");
  const summary = h("p", { class: "lead", "data-sequence-summary": "" });
  const reason = h("p", { "data-sequence-reason": "" }, advice.reason);
  const evidence = h("p", { class: "fine" }, advice.evidenceNote);
  const report = h("p", { class: "fine" });
  let manualSupport = false;
  const update = () => {
    teacherLink.href = sequenceLink(selection);
    studentLink.href = sequenceLink(selection, "student");
    familyLink.href = sequenceLink(selection, "family");
    summary.textContent = `${selection.focus} emphasis · ${SEQUENCE_SUPPORTS.find(([key]) => key === selection.support)?.[1]} · ${SEQUENCE_UNITS.find(([key]) => key === selection.unit)?.[1]}, week ${selection.week}`;
    status.textContent = "";
    reason.textContent = advice.reason;
    evidence.textContent = advice.evidenceNote;
    report.textContent = advice.report ? `Teacher reference: ${advice.report.assessment === "KINDERGARTEN_ACCESS" ? "Kindergarten ACCESS" : "ACCESS"} ${advice.report.year} · tested grade ${advice.report.testedGrade ?? "not recorded"}${advice.report.level != null ? ` · ${advice.focus} ${advice.report.level.toFixed(1)}` : ""}. Confirm the learner's current grade below.` : "";
  };
  const set = (key) => (value) => {
    selection[key] = value;
    if (key === "support") manualSupport = true;
    if (key === "focus") {
      advice = recommendSequence({ student, state: ws.state, today: ws.today || new Date(), focus: value });
      if (!manualSupport) {
        selection.support = advice.support;
        const control = document.getElementById(`${id}Support`);
        if (control) control.value = advice.support;
      }
    }
    update();
  };
  const share = (audience, text) => h("button", { type: "button", class: "btn", on: { click: async () => {
    const href = new URL(sequenceLink(selection, audience), location.origin).href;
    const copied = await copyText(href);
    status.textContent = copied ? `${text} copied. It contains the grade, goal, week and support choices only.` : "The browser could not copy the link. Open the preview and copy its address.";
  } } }, text);
  update();
  return h("section", { class: "pi-card pi-stack", "aria-labelledby": `${id}Title`, "data-learning-path-panel": "" },
    h("h3", { id: `${id}Title` }, "Turn the data into a learning path"),
    picker ? studentPicker(ws) : null,
    h("p", {}, "Review a starting point for this student, then open the lesson or share it. Every lesson still includes listening, reading, speaking and writing."),
    summary,
    reason,
    report,
    advice.warnings.length ? h("div", { class: "pi-note", "data-sequence-review": "" }, h("strong", {}, "Review before teaching. "), advice.warnings.join(" ")) : null,
    !advice.gradeKnown ? h("p", { class: "pi-note" }, "No supported K–8 grade is on file. Grades 6–8 is only the preview default; choose the student's current grade before sharing.") : null,
    evidence,
    field(`${id}Band`, "Current grade", SEQUENCE_BANDS, selection.band, set("band")),
    h("details", { class: "pi-details" },
      h("summary", {}, "Change the starting point or help"),
      h("div", { class: "pi-row" },
        field(`${id}Domain`, "Practice emphasis", SEQUENCE_DOMAINS.map((d) => [d, d]), selection.focus, set("focus")),
        field(`${id}Support`, "Starting help", [["scaffold", "More help"], ["guided", "Some help"], ["independent", "Try first"]], selection.support, set("support")),
        field(`${id}Unit`, "Start with this unit", SEQUENCE_UNITS, selection.unit, set("unit")),
        field(`${id}Week`, "Week in the unit", [["1", "1 · Explore"], ["2", "2 · Practice"], ["3", "3 · Connect"], ["4", "4 · Transfer"]], selection.week, set("week")),
      ),
      h("p", { class: "fine" }, "The unit comes from the active learning cycle when one has a matching language use; otherwise it starts at the beginning. ACCESS alone cannot identify which lesson a student has learned."),
    ),
    h("div", { class: "pi-row" }, teacherLink, studentLink, familyLink),
    h("div", { class: "pi-row" }, share("student", "Copy student link"), share("family", "Copy family link")),
    status,
    h("details", { class: "pi-details" },
      h("summary", {}, "How the suggestion works"),
      h("p", {}, "A saved classroom goal or active learning cycle takes priority for the practice emphasis. Otherwise, the lowest available reported ACCESS domain level suggests an emphasis; tied domains are named together. A small score difference may reflect measurement error."),
      h("p", {}, "Starting help is a site planning rule: reported levels below 3 suggest more help; 3 to below 5 suggest some help; 5 to 6 suggest trying first. These are editable practice defaults, not WIDA placement rules. Older or unverified reports start with some help for teacher review."),
      h("p", {}, "Use the linked classroom observations to confirm or change the help. A single score or observation never marks a unit mastered. Names, scores, roster IDs and teacher notes stay out of the shared links."),
      h("a", { href: "https://wida.wisc.edu/assess/access/scores-reports" }, "WIDA guidance on using ACCESS scores"),
    ),
  );
}
