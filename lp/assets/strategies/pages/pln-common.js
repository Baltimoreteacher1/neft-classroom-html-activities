// Shared helpers for the planner, writing-routine and goals pages (area "pln"): taxonomy labels, recommendation
// reasons as text, focus-safe re-rendering, ids, and the optional .docx export with a print fallback.
import { download, printOnly, toast } from "../../lib.js";
import { esc, L, t, tr } from "../ui.js";

export const uid = (p) =>
  `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Label for an id in a taxonomy list (domains, keyLanguageUses, lessonPhases, subjects, focus, writingRoutines). */
export function label(ref, list, id) {
  const row = ref?.taxonomy?.[list]?.find((x) => x.id === id);
  return row ? L(row) : String(id ?? "");
}
/** <option> list from a taxonomy list. */
export function options(ref, list, selected, { blank = "" } = {}) {
  const rows = ref.taxonomy[list];
  return `${blank ? `<option value="">${esc(blank)}</option>` : ""}${rows
    .map(
      (r) =>
        `<option value="${esc(r.id)}"${r.id === selected ? " selected" : ""}>${esc(L(r))}</option>`,
    )
    .join("")}`;
}
export const gradeName = (g) =>
  Number(g) === 0 ? t("ss.pln.gradeK") : t("ss.pln.gradeN", { n: g });
export function gradeOptions(selected) {
  return Array.from(
    { length: 13 },
    (_, g) =>
      `<option value="${g}"${String(g) === String(selected) ? " selected" : ""}>${esc(gradeName(g))}</option>`,
  ).join("");
}

/** Recommendation reasons (recommend.js) as plain text. Uses a shared ss.why.* string when one exists. */
export function whyText(r, ref) {
  const p = { ...r.params };
  if (p.domain) p.domain = label(ref, "domains", p.domain);
  if (p.klu) p.klu = label(ref, "keyLanguageUses", p.klu);
  if (p.phase) p.phase = label(ref, "lessonPhases", p.phase);
  if (p.subject) p.subject = label(ref, "subjects", p.subject);
  if (p.focus) p.focus = label(ref, "focus", p.focus);
  return tr(r.key) ? t(r.key, p) : t(`ss.pln.${r.key.slice(3)}`, p);
}
export const whyList = (reasons, ref) =>
  reasons?.length
    ? `<ul class="ss-why pln-why">${reasons.map((r) => `<li>${esc(whyText(r, ref))}</li>`).join("")}</ul>`
    : "";

/** Re-render a region without losing the keyboard focus or caret of the control the teacher is using. */
export function keepFocus(fn) {
  const a = document.activeElement;
  const id = a?.id;
  const key = a?.getAttribute?.("data-focus");
  const sel = a && "selectionStart" in a ? [a.selectionStart, a.selectionEnd] : null;
  fn();
  const next = id
    ? document.getElementById(id)
    : key
      ? document.querySelector(`[data-focus="${CSS.escape(key)}"]`)
      : null;
  if (next && next !== document.activeElement) {
    next.focus({ preventScroll: true });
    if (sel && "setSelectionRange" in next)
      try {
        next.setSelectionRange(sel[0], sel[1]);
      } catch {}
  }
}

/** Status line for the page's live region. */
export function announce(el, msg) {
  if (!el) return;
  el.textContent = "";
  setTimeout(() => {
    el.textContent = msg;
  }, 30);
  toast(msg);
}

/** Error summary with links to the fields; marks each field invalid. errors: [{field, msg}] */
export function showErrors(box, form, errors) {
  for (const el of form.querySelectorAll("[aria-invalid]")) el.removeAttribute("aria-invalid");
  if (!errors.length) {
    box.hidden = true;
    box.innerHTML = "";
    return true;
  }
  for (const e of errors) form.querySelector(`#${e.field}`)?.setAttribute("aria-invalid", "true");
  box.hidden = false;
  box.innerHTML = `<p><strong>${esc(t("ss.pln.err.title"))}</strong></p><ul>${errors
    .map((e) => `<li><a href="#${esc(e.field)}">${esc(e.msg)}</a></li>`)
    .join("")}</ul>`;
  box.focus();
  return false;
}

/** The week's Monday (ISO date) for any ISO date. */
export function mondayOf(iso) {
  const d = new Date(`${iso}T12:00:00`);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d.toISOString().slice(0, 10);
}
export function addDays(iso, n) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
export const isIsoDate = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !Number.isNaN(Date.parse(`${s}T12:00:00`));
export function longDate(iso, lang) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(lang === "es" ? "es" : "en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

/**
 * Word download through the shared export bundle when it is present (lp/assets/strategies/export.bundle.js with
 * makeDocx({title, sections}) -> Blob). doc: {title, filename, sections: [{heading, meta, blocks, pageBreakBefore}]}.
 * Without the bundle the printable version opens instead, so the button always does something useful.
 */
export async function docxOrPrint(doc, printEl) {
  let mod = null;
  try {
    mod = await import("/lp/assets/strategies/export.bundle.js");
  } catch {
    mod = null;
  }
  if (typeof mod?.makeDocx !== "function") {
    toast(t("ss.pln.docx.missing"));
    printOnly(printEl);
    return false;
  }
  try {
    const out = await mod.makeDocx({ title: doc.title, sections: doc.sections, cover: doc.cover, footer: doc.footer });
    const blob =
      out instanceof Blob
        ? out
        : new Blob([out], {
            type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          });
    download(doc.filename, blob);
    return true;
  } catch (err) {
    console.warn(err);
    toast(t("ss.pln.docx.missing"));
    printOnly(printEl);
    return false;
  }
}

/** A filename-safe slug from a title. */
export const fileSlug = (s) =>
  String(s || "plan")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50) || "plan";
