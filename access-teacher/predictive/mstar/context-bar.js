// Sticky context bar: class, student (with previous/next), subject, school year and plan cycle in one place.
// It stays visible across tabs so the teacher always knows whose data they are looking at.
import { h } from "../dom.js";
import { SUBJECTS } from "./registry.js";
import { toggleHelp } from "./shortcuts.js";
import { button, select } from "./ui.js";

const wide = () => window.matchMedia?.("(min-width: 900px)").matches ?? true;

export function contextBar(ctl) {
  const { ws } = ctl;
  const ids = ws.students.map((s) => s.id);
  const idx = ids.indexOf(ws.studentId);
  const modeBtn = (mode, label) => button(label, () => ctl.setMode(mode), { kind: `msx-mode${ws.mode === mode ? " is-on" : ""}` });
  const stepBtn = (delta, label, glyph) =>
    h("button", { type: "button", class: "btn msx-btn msx-step-btn", "aria-label": label, disabled: ids.length < 2, on: { click: () => ctl.step(delta) } }, glyph);

  const controls = h(
    "div",
    { class: "msx-ctx-controls" },
    h("div", { class: "msx-modes", role: "group", "aria-label": "Which class" }, modeBtn("real", "My class"), modeBtn("demo", "Demo class")),
    h(
      "div",
      { class: "msx-ctx-student" },
      stepBtn(-1, "Previous student", "‹"),
      ctl.studentSelect(),
      stepBtn(1, "Next student", "›"),
    ),
    h(
      "div",
      { class: "msx-subject-pills", role: "group", "aria-label": "Active subject" },
      ctl.subjectIds.map((id) =>
        h("button", { type: "button", class: `msx-subject-pill${ws.subject === id ? " is-on" : ""}`, "aria-pressed": String(ws.subject === id), on: { click: () => ctl.selectSubject(id) } }, SUBJECTS[id].short),
      ),
    ),
    select(ctl.years.map((y) => ({ value: y, label: y })), { id: "msxYear", value: ws.year, label: "School year", onChange: ctl.setYear }),
    select(ctl.cycleWeeks.map((w) => ({ value: w, label: `${w} weeks` })), { id: "msxWeeks", value: ws.weeks, label: "Plan cycle", onChange: (v) => ctl.setWeeks(Number(v)) }),
    h("button", { type: "button", class: "btn msx-btn btn-quiet", on: { click: toggleHelp }, "aria-haspopup": "dialog", "aria-label": "Keyboard shortcuts" }, "Keys (?)"),
  );

  const details = h(
    "details",
    { class: "msx-ctx", open: wide() },
    h("summary", {}, h("span", { class: "msx-ctx-sum" }, "Class, student, subject, year, weeks"), h("span", { class: "msx-ctx-change" }, "Change")),
    controls,
  );
  return h("div", { class: "msx-context no-print" }, details);
}

/** Slim "who am I looking at" strip that rides in the sticky tab row, so context survives scrolling and tab changes. */
export function contextChip(ctl) {
  const { ws } = ctl;
  const name = ws.studentId === ctl.CLASS ? "Whole class" : ctl.currentStudent()?.name || "No student";
  const nav = (delta, label, glyph) =>
    h("button", { type: "button", class: "msx-chip-btn", "aria-label": label, disabled: ws.students.length < 2, on: { click: () => ctl.step(delta) } }, glyph);
  return h(
    "div",
    { class: "msx-chip no-print", role: "group", "aria-label": "Current view" },
    nav(-1, "Previous student", "‹"),
    h("span", { class: "msx-chip-text" }, h("strong", {}, name), ` · ${SUBJECTS[ws.subject].short}${ws.mode === "demo" ? " · DEMO" : ""}`),
    nav(1, "Next student", "›"),
  );
}
