// Intervention Log: small DOM helpers shared by the page modules.
import { activeClass } from "/assets/tt-kit/roster.js";

export const $ = (id) => document.getElementById(id);

/** options: ["Tier 2"] or [["value", "Label"]]. */
export function fillSelect(sel, options, current) {
  sel.innerHTML = options
    .map((o) => {
      const [value, label] = Array.isArray(o) ? o : [o, o];
      return `<option value="${value}">${label}</option>`;
    })
    .join("");
  if (current !== undefined) sel.value = current;
}

/** Selects `value`, adding it as an option first if an older record used a value the list no longer offers. */
export function setSelect(sel, value) {
  if (value && ![...sel.options].some((o) => o.value === value)) {
    sel.append(new Option(value, value));
  }
  sel.value = value;
}

/** Close buttons (data-close) and, when `backdrop` is true, a click outside the box. */
export function wireDialog(dlg, { backdrop = false } = {}) {
  dlg.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || (backdrop && e.target === dlg)) dlg.close();
  });
}

/** An in-page replacement for confirm(). Resolves true only when the teacher presses the action button. */
export function confirmDialog(title, text, okLabel) {
  const dlg = $("confirmDlg");
  $("confirmTitle").textContent = title;
  $("confirmText").textContent = text;
  $("confirmOk").textContent = okLabel;
  dlg.returnValue = "";
  return new Promise((resolve) => {
    dlg.addEventListener("close", () => resolve(dlg.returnValue === "ok"), { once: true });
    dlg.showModal();
  });
}

export const anyDialogOpen = () => Boolean(document.querySelector("dialog[open]"));

/** Students of the active class, or none when the class list cannot be read (for example blocked storage). */
export function classStudents() {
  try {
    return activeClass()?.students || [];
  } catch {
    return [];
  }
}
