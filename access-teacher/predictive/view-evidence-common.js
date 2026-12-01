// Small helpers shared by the evidence views.
import { h } from "./dom.js";
import { RUBRICS } from "./evidence-rubrics.js";

let seq = 0;
export const uid = (p = "ev") => `${p}-${++seq}`;

/** Save a new immutable state into the live ws.state object (keeps the reference other views hold). */
export function commit(ws, next) {
  Object.assign(ws.state, next);
  ws.save();
}

export const studentName = (ws, id) => ws.students.find((s) => s.id === id)?.name || id;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (iso, withYear = true) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ""}`;
};

export const field = (label, control, id) =>
  h("div", { class: "pi-field ev-field" }, h("label", { for: id }, label), control);

/** <select> from [value, label] pairs; `selected` is set per option because value is applied before children. */
export function select(id, options, value, attrs = {}) {
  return h(
    "select",
    { id, ...attrs },
    options.map(([v, l]) => h("option", { value: v, selected: v === value }, l)),
  );
}

/** Rubric <select> grouped by domain ("Any domain" for rubrics the teacher assigns a domain to). */
export function rubricSelect(id, value, attrs = {}) {
  const groups = new Map();
  for (const r of RUBRICS) groups.set(r.domain || "Any domain", [...(groups.get(r.domain || "Any domain") || []), r]);
  return h(
    "select",
    { id, ...attrs },
    [...groups.entries()].map(([g, list]) =>
      h("optgroup", { label: g }, list.map((r) => h("option", { value: r.id, selected: r.id === value }, r.title))),
    ),
  );
}

export const studentOptions = (ws) => ws.students.map((s) => [s.id, s.section && s.section !== "Unsorted" ? `${s.name} (${s.section})` : s.name]);
