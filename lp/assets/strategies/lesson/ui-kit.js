// Form pieces the lesson editor shares. Labels come from the site dictionary (ss.lsn.*).
import { t } from "../ui.js";
import { el, nextId } from "./dom.js";

export const T = (k, p) => t(`ss.lsn.${k}`, p);
export const button = (label, click, cls = "btn ghost", attrs = {}) => el("button", { type: "button", class: cls, text: label, on: { click }, ...attrs });

/** A labelled text field. `save` runs when the teacher leaves the field, so one edit is one change (and one undo). */
export function field(label, value, save, { rows = 1, lang, help = "", type = "text", max = 600, min } = {}) {
  const id = nextId("f");
  const input = rows > 1 ? el("textarea", { id, rows, lang, maxlength: max }) : el("input", { id, type, lang, maxlength: type === "text" ? max : null, min });
  input.value = value ?? "";
  if (help) input.setAttribute("aria-describedby", `${id}-h`);
  let last = input.value;
  input.addEventListener("change", () => {
    if (input.value !== last) save((last = input.value));
  });
  return el("div", { class: "field lsn-field" }, el("label", { for: id, text: label }), help ? el("p", { class: "help", id: `${id}-h`, text: help }) : null, input);
}
/** English beside Spanish for one piece of lesson text. */
export const pairField = (label, value, save, opts = {}) =>
  el("div", { class: "lsn-pair" },
    field(T("inEnglish", { label }), value?.en, (en) => save({ ...value, en }), { ...opts, lang: "en" }),
    field(T("inSpanish", { label }), value?.es, (es) => save({ ...value, es }), { ...opts, lang: "es", help: "" }));
export function select(label, options, value, save, { hidden = false } = {}) {
  const id = nextId("s");
  const s = el("select", { id, on: { change: () => save(s.value) } }, options.map(([v, name]) => el("option", { value: v, text: name })));
  s.value = value ?? "";
  return el("div", { class: "field lsn-field" }, el("label", { for: id, text: label, class: hidden ? "visually-hidden" : null }), s);
}
export function check(label, on, save, note = "") {
  const box = el("input", { type: "checkbox", on: { change: () => save(box.checked) } });
  box.checked = on;
  return el("label", { class: "lsn-check" }, box, el("span", {}, el("span", { text: label }), note ? el("span", { class: "muted", text: note }) : null));
}
export const lines = (v) => String(v).split("\n").map((x) => x.trim()).filter(Boolean);
/** A yes/no question in the page, not a browser dialog. Focus goes to the safe answer and returns to the button. */
export function ask(host, question, yes, act) {
  const from = document.activeElement;
  const close = () => {
    box.remove();
    from?.focus?.();
  };
  const no = button(T("no"), close);
  const box = el("div", { class: "note amber lsn-ask", role: "alertdialog", "aria-label": question, on: { keydown: (e) => e.key === "Escape" && close() } }, el("p", { text: question }), el("div", { class: "btn-row" }, no, button(yes, () => { box.remove(); act(); }, "btn")));
  host.querySelector(".lsn-ask")?.remove();
  host.append(box);
  no.focus();
}
