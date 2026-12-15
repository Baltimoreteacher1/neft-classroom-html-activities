// Shared by the "Bring my curriculum" views: the workspace store, the page state, text, saving and focus.
import { esc, L, t } from "../ui.js";
import { ws } from "../ws.js";
import { keepFocus } from "./pln-common.js";

export { ws };

export const c = (key, params) => t(`ss.cur.${key}`, params);
export const h = (key, params) => esc(c(key, params));
export { esc };

/** Page state that is never saved: the file being checked, open rows, the running job. */
export const S = {
  root: null,
  view: null,
  catalog: [],
  rank: null,
  week: null,
  flow: null, // {source, resolved: Set, columns, updating, keepText, pasted, link}
  open: "", // the lesson whose form is open
  confirm: "", // the delete that is waiting for a second press
  job: null,
  message: null, // {kind: "error"|"info", text}
};

export const curriculum = (id) => ws.state.curricula.find((x) => x.id === id);
export const draftById = (id) => ws.state.drafts.find((x) => x.id === id);

/** Change one saved map. Says so when the device refused to keep it. */
export function saveCurriculum(id, fn) {
  const ok = ws.update((s) => {
    const cur = s.curricula.find((x) => x.id === id);
    if (!cur) return;
    fn(cur, s);
    cur.updated = new Date().toISOString();
  });
  if (!ok) notSaved();
  return ok;
}
export function saveState(fn) {
  const ok = ws.update(fn);
  if (!ok) notSaved();
  return ok;
}
function notSaved() {
  S.message = { kind: "error", text: c(ws.readOnly ? "err.newer" : "err.save") };
}

let live;
/** The polite status line. Outside the part that is drawn again, so an announcement is never cut off. */
export function say(text) {
  if (!live) return;
  live.textContent = "";
  setTimeout(() => {
    live.textContent = text;
  }, 40);
}
export function setup(root) {
  live = document.createElement("p");
  live.className = "cur-status";
  live.setAttribute("role", "status");
  const body = document.createElement("div");
  root.append(live, body);
  S.root = body;
}

/** Text typed but not saved yet, by field id, so drawing the same view again never loses it. */
const unsaved = () =>
  [...S.root.querySelectorAll("textarea[id], input[type=text][id], input[type=url][id]")]
    .filter((x) => x.value !== x.defaultValue)
    .map((x) => [x.id, x.defaultValue, x.value]);
function putBack(fields) {
  for (const [id, was, typed] of fields) {
    const el = document.getElementById(id);
    if (el && el.defaultValue === was) el.value = typed;
  }
}

/** Draw the current view. `focus` is a selector to move to; without it the focused control keeps its place. */
export function draw(focus) {
  const run = () => {
    const note = S.message
      ? `<div class="note ${S.message.kind === "error" ? "amber" : ""}" id="cur-message" tabindex="-1"${S.message.kind === "error" ? ' role="alert"' : ""}><p>${esc(S.message.text)}</p></div>`
      : "";
    S.root.innerHTML = note + S.view.html();
  };
  if (focus) {
    run();
    const el = S.root.querySelector(focus);
    el?.focus();
    el?.scrollIntoView({ block: "nearest" });
  } else {
    const typed = unsaved();
    keepFocus(() => {
      run();
      putBack(typed);
    });
    // The control that was pressed may be gone (a removed row): never drop the focus to the top of the page.
    if (document.activeElement === document.body && S.view.lost)
      S.root.querySelector(S.view.lost)?.focus({ preventScroll: true });
  }
}
/** Go to a view by address, so Back and links work. */
export function go(hash) {
  if (location.hash === hash) dispatchEvent(new Event("hashchange"));
  else location.hash = hash;
}

/* ---------- small pieces of markup ---------- */

export const button = (act, label, { id = "", cls = "btn ghost", disabled = false, name = "" } = {}) =>
  `<button type="button" class="${cls}" data-act="${act}"${id ? ` data-id="${esc(id)}"` : ""} data-focus="${esc(`${act}:${id}`)}"${name ? ` aria-label="${esc(name)}"` : ""}${disabled ? ' aria-disabled="true"' : ""}>${esc(label)}</button>`;

export const heading = (key, params, level = 2) =>
  `<h${level} id="cur-h" tabindex="-1">${h(key, params)}</h${level}>`;

export function select(id, label, options, value, data = "") {
  return `<div class="field"><label for="${id}">${esc(label)}</label><select id="${id}" ${data}>${options
    .map(([v, text]) => `<option value="${esc(v)}"${String(v) === String(value) ? " selected" : ""}>${esc(text)}</option>`)
    .join("")}</select></div>`;
}
export const gradeOptions = () => [
  ["", c("choose")],
  ["K", c("gradeK")],
  ...Array.from({ length: 12 }, (_, i) => [String(i + 1), c("gradeN", { n: i + 1 })]),
];
export const SUBJECTS = ["math", "science", "ela", "social-studies"];
export const subjectName = (id) => (SUBJECTS.includes(id) ? c(`subject.${id}`) : id);
export const rowTitle = (row) => L({ en: row.t, es: row.es || row.t });

/** "Row 3" / "Page 2" / "Section 4": where a fact came from. */
export function pointer(src) {
  if (!src) return "";
  return `${c(`src.${src.kind}`, { n: src.at })}${src.quote ? `: “${src.quote}”` : ""}`;
}
