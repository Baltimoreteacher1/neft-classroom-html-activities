// Parts of the Class data importer: the column-mapping panel with live counts and preview, the in-page confirmation
// step, and the download helper. No window.confirm or alert anywhere.
import { buildHeaders, FIELD_KINDS, pct } from "./cd-core.js";
import { diagnose } from "./cd-import.js";
import { h, table } from "./dom.js";

/** Save text as a file on this device. */
export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

/** Column choices + usable/skipped counts (with reasons) + the first five records, all live. */
export function mappingPanel({ rows, fields, onField, idPrefix }) {
  const headers = buildHeaders(rows);
  const d = diagnose(rows, fields);
  const selects = FIELD_KINDS.map((k) => {
    const id = `${idPrefix}-${k.id}`;
    return h(
      "div",
      { class: "pi-field cd-field" },
      h("label", { for: id }, `${k.label}${k.required ? " (required)" : ""}`),
      h(
        "select",
        { id, "data-map": k.id, on: { change: (e) => onField(k.id, e.target.value, id) } },
        h("option", { value: "", selected: !fields[k.id] }, k.required ? "Choose a column" : "Not used"),
        headers.map((x) => h("option", { value: x, selected: fields[k.id] === x }, x)),
      ),
      h("span", { class: "cd-hint" }, k.hint),
    );
  });
  const ok = d.usable > 0;
  return h(
    "div",
    { class: "cd-mapping" },
    h("div", { class: "cd-controls" }, selects),
    h(
      "div",
      { class: `pi-note cd-counts${ok ? "" : " is-bad"}`, role: "status", "data-cd-counts": "" },
      h("p", {}, h("strong", {}, `${d.usable} of ${d.total} rows can be used`), d.skipped ? `; ${d.skipped} will be skipped.` : "."),
      d.reasons.length ? h("ul", {}, d.reasons.map((r) => h("li", {}, `${r.count} ${r.count === 1 ? "row" : "rows"}: ${r.reason}`))) : null,
      d.outOfRange ? h("p", {}, `${d.outOfRange} usable ${d.outOfRange === 1 ? "score is" : "scores are"} below 0 or above 100. Check that the Score column holds percents.`) : null,
    ),
    d.preview.length
      ? table(
          "First records as the Studio will read them",
          ["Student", "Score", "Standard", "Assessment", "Class / Period"],
          d.preview.map((r) => [r.student, pct(r.score, 1), r.standard, r.assessment, r.className]),
        )
      : h("p", { class: "pi-note" }, "No records yet. Choose the Student and Score columns above."),
  );
}

/** A yes / no step shown in the page. `yes` runs the action; `no` only closes the step. */
export function confirmPanel({ title, text, yes, onYes, onNo }) {
  return h(
    "section",
    { class: "pi-card cd-confirm", id: "cd-confirm", role: "group", "aria-labelledby": "cd-confirm-h", tabindex: "-1", "data-cd-confirm": "" },
    h("h3", { id: "cd-confirm-h" }, title),
    h("p", {}, text),
    h(
      "div",
      { class: "cd-actions" },
      h("button", { type: "button", class: "btn btn-primary cd-danger", "data-cd-yes": "", on: { click: onYes } }, yes),
      h("button", { type: "button", class: "btn", "data-cd-no": "", on: { click: onNo } }, "Keep what I have"),
    ),
  );
}
