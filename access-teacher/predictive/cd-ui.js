// Pieces shared by the Class data views: the status bar with the import button, the empty state, the filter bar
// and the "no records match" note. Built with h() only; every value is a text node.
import { clamp, emptyState } from "./cd-core.js";
import { h } from "./dom.js";

const ALL = "All";

export const importButton = (ws, label = "Import / manage class data") =>
  h("button", { type: "button", class: "btn small cd-import-btn", "data-cd-import": "", on: { click: () => ws.go("cd-data") } }, label);

/** One line above every Class data view: what is loaded, and the way to the importer (or back from it). */
export function classDataBar(ws, tabId) {
  const n = ws.cdRecords().length;
  const students = n ? ws.cdAvailable().students.length : 0;
  const status = n
    ? `${n} score records · ${students} students${ws.cd.sample ? " · sample data" : ""}`
    : "No class data loaded yet";
  return h(
    "div",
    { class: "cd-bar", role: "group", "aria-label": "Class data" },
    h("p", { class: "cd-bar-status" }, status),
    tabId === "cd-data"
      ? h("button", { type: "button", class: "btn small", on: { click: () => ws.go("cd-overview") } }, "Back to class overview")
      : importButton(ws),
  );
}

/** No data yet: say what to bring and offer the two ways in. */
export function emptyClassData(ws) {
  return h(
    "div",
    { class: "pi-empty cd-empty", "data-cd-empty": "" },
    h("h2", {}, "No class data yet"),
    h("p", {}, "Class data is assessment scores by student, standard and assessment: quiz, unit check or benchmark results."),
    h("p", {}, h("strong", {}, "What to bring: "), "a spreadsheet or CSV with one row per score. The best columns are Student Name, Score, Standard, Assessment and Class/Period. You can add attendance or other student-level columns afterward."),
    h(
      "div",
      { class: "cd-actions" },
      h("button", { type: "button", class: "btn btn-primary", "data-cd-go-import": "", on: { click: () => ws.go("cd-data") } }, "Import class data"),
      h("button", { type: "button", class: "btn", "data-cd-sample": "", on: { click: () => ws.cdLoadSample() } }, "Try the sample class data"),
    ),
    h("p", { class: "pi-note" }, "Scores stay on this device. Nothing is uploaded."),
  );
}

/** Filters hid every record: say so and give the way out. */
export const noMatch = (ws) =>
  h(
    "div",
    { class: "pi-note cd-nomatch", role: "status", "data-cd-nomatch": "" },
    h("p", {}, "No score records match these filters."),
    h("button", { type: "button", class: "btn small", on: { click: () => ws.cdSet({ filters: emptyState().filters }) } }, "Reset filters"),
  );

/** Re-render after a filter change and put the keyboard back on the control that changed. */
function keep(ws, patch, focusId) {
  ws.cdSet({ filters: patch });
  document.getElementById(focusId)?.focus();
}

function selectField(ws, key, label, allLabel, items) {
  const f = ws.cd.filters;
  const id = `cd-f-${key}`;
  return h(
    "div",
    { class: "pi-field cd-field" },
    h("label", { for: id }, label),
    h(
      "select",
      { id, on: { change: (e) => keep(ws, { [key]: e.target.value }, id) } },
      h("option", { value: ALL, selected: f[key] === ALL || !items.includes(f[key]) }, allLabel),
      items.map((v) => h("option", { value: v, selected: f[key] === v }, v)),
    ),
  );
}

function targetField(ws) {
  const f = ws.cd.filters;
  const num = h("input", { type: "number", id: "cd-f-target", min: 40, max: 95, step: 1, value: f.target, "aria-describedby": "cd-f-target-hint" });
  const range = h("input", { type: "range", id: "cd-f-target-range", min: 40, max: 95, step: 1, value: f.target, "aria-label": "Proficiency target slider, 40 to 95 percent", class: "cd-range" });
  range.addEventListener("input", () => {
    num.value = range.value;
  });
  range.addEventListener("change", () => keep(ws, { target: Number(range.value) }, "cd-f-target-range"));
  num.addEventListener("change", () => keep(ws, { target: clamp(Math.round(Number(num.value) || 70), 40, 95) }, "cd-f-target"));
  return h(
    "div",
    { class: "pi-field cd-field" },
    h("label", { for: "cd-f-target" }, "Proficiency target (%)"),
    num,
    range,
    h("span", { id: "cd-f-target-hint", class: "cd-hint" }, "40 to 95. Scores at or above it count as meeting the target."),
  );
}

/** Multi-select as a disclosure with Select all / Select none; null in the saved filter means "everyone". */
function multiField(ws, kind, label, items) {
  const picked = ws.cd.filters[kind];
  const sel = new Set(picked ? picked.filter((v) => items.includes(v)) : items);
  const set = (arr, focusId) => keep(ws, { [kind]: arr.length === items.length ? null : arr }, focusId);
  const det = h("details", { class: "cd-multi", open: Boolean(ws.sub.cdOpen?.[kind]), "data-cd-multi": kind });
  det.addEventListener("toggle", () => {
    ws.sub.cdOpen = { ...(ws.sub.cdOpen || {}), [kind]: det.open };
  });
  det.append(
    h("summary", {}, `${label} (${sel.size} of ${items.length})`),
    h(
      "div",
      { class: "cd-multi-body", role: "group", "aria-label": label },
      h(
        "div",
        { class: "cd-multi-actions" },
        h("button", { type: "button", class: "btn small", id: `cd-f-${kind}-all`, on: { click: () => set([...items], `cd-f-${kind}-all`) } }, `Select all ${label.toLowerCase()}`),
        h("button", { type: "button", class: "btn small", id: `cd-f-${kind}-none`, on: { click: () => set([], `cd-f-${kind}-none`) } }, `Select none`),
      ),
      items.map((v, i) => {
        const id = `cd-f-${kind}-${i}`;
        return h(
          "label",
          { class: "pi-check", for: id },
          h("input", { type: "checkbox", id, checked: sel.has(v), on: { change: (e) => set(e.target.checked ? items.filter((x) => sel.has(x) || x === v) : items.filter((x) => sel.has(x) && x !== v), id) } }),
          v,
        );
      }),
    ),
  );
  return det;
}

/** The focus controls every Class data view shares. */
export function filterBar(ws) {
  const avail = ws.cdAvailable();
  return h(
    "section",
    { class: "pi-card cd-filters no-print", "aria-labelledby": "cd-filters-h" },
    h("h3", { id: "cd-filters-h" }, "Focus controls"),
    h("p", { class: "cd-hint" }, "Filter by class, assessment, student, standards and target score. Every Class data view updates from these controls."),
    h(
      "div",
      { class: "cd-controls" },
      selectField(ws, "className", "Class / Period", "All classes", avail.classes),
      selectField(ws, "assessment", "Assessment", "All assessments", avail.assessments),
      selectField(ws, "focusStudent", "Quick student focus", "All selected students", avail.students),
      targetField(ws),
    ),
    h("div", { class: "cd-multis" }, multiField(ws, "students", "Students", avail.students), multiField(ws, "standards", "Standards", avail.standards)),
  );
}
