// BCPSS Writing Lab — print and download at every point in the assignment.
//   · savePanel(): what to print or save from here (this step, all my work so far, the finished piece, a blank packet),
//   · stepSave(): the compact version at the foot of every step,
//   · printFab(): a "Print / Save" button that stays on screen on every page and opens the panel in a dialog.
// Files are made on demand by POST /api/bcpss/export/<unit> (wl-export.js); nothing is stored on the server.
import { h } from "./wl-core.js";
import { exportHref, workDownloads } from "./wl-export.js";
import { bi } from "./wl-lang.js";

/** Step key (the ?step= value) → the part of the student's work that step owns. */
const SCOPE = {
  notes: "notes",
  bbs: "bbs",
  expand: "expand",
  frag: "frag",
  appos: "appos",
  sub: "sub",
  plan: "spo",
  counter: "counter",
  pic: "pic",
  oral: "oral",
  draft: "draft",
  revise: "revise",
  mpo: "mpo",
};
export const scopeOf = (stepKey) => SCOPE[stepKey] || "";

const group = (title, es, hint, body) =>
  h(
    "div",
    { class: "wl-save__group" },
    h("h3", null, ...bi(title, es)),
    hint ? h("p", { class: "wl-field__hint" }, hint) : null,
    body,
  );

const packetLinks = () =>
  h(
    "div",
    { class: "wl-publish" },
    h(
      "a",
      {
        class: "st-btn st-btn--sm",
        href: exportHref("writing", "pdf"),
        target: "_blank",
        rel: "noopener",
      },
      "PDF",
    ),
    h("a", { class: "st-btn st-btn--sm", href: exportHref("writing", "docx") }, "Word"),
    h(
      "a",
      {
        class: "st-btn st-btn--ghost st-btn--sm",
        href: exportHref("writing", "html"),
        target: "_blank",
        rel: "noopener",
      },
      "Web page",
    ),
  );

/** Everything a writer can print or save from the current page. stepTitle names the step on screen, if any. */
export function savePanel({ stepKey = "", stepTitle = "", doneChecks }) {
  const only = scopeOf(stepKey);
  return h(
    "section",
    { class: "wl-save", "aria-label": "Print or save" },
    only
      ? group(
          `This step: ${stepTitle}`,
          "Este paso",
          "Just what you wrote on this step.",
          workDownloads(doneChecks, { only }),
        )
      : null,
    group(
      "All my work so far",
      "Todo mi trabajo hasta ahora",
      "Your plan, practice and paragraph in one file.",
      workDownloads(doneChecks),
    ),
    group(
      "My finished piece",
      "Mi texto terminado",
      "Only the paragraph, with your name, laid out like a published page.",
      workDownloads(doneChecks, { published: true }),
    ),
    group(
      "Blank packet to write on paper",
      "Cuadernillo en blanco para escribir en papel",
      "Every step on paper, at your level.",
      packetLinks(),
    ),
  );
}

/** Compact Print & Download card at the top of the Writing Lab overview and every step. */
export function topSaveCard({ stepKey = "", stepTitle = "", doneChecks, onMore }) {
  const only = scopeOf(stepKey);
  const title = only ? `Print & Download: ${stepTitle}` : "Print & Download Writing Lab";
  const sub = only
    ? "Print or save this step as Word (.docx) or PDF — or open all packet options."
    : "Print or download your writing so far, your finished piece, or the blank paper packet.";
  return h(
    "section",
    {
      class: "bcpss-export-card no-print",
      role: "region",
      "aria-label": "Print and download Writing Lab",
    },
    h(
      "div",
      { class: "bcpss-export-card__copy" },
      h("p", { class: "bcpss-export-card__title" }, ...bi(title, "Imprimir o guardar")),
      h("p", { class: "bcpss-export-card__sub" }, sub),
    ),
    h(
      "div",
      { class: "bcpss-export-card__actions" },
      workDownloads(doneChecks, { only }),
      h(
        "button",
        {
          type: "button",
          class: "bcpss-export-btn bcpss-export-btn--ghost",
          "aria-haspopup": "dialog",
          onclick: onMore,
        },
        "All print & save options",
      ),
    ),
  );
}

/** Compact "keep a copy" row at the foot of a step. */
export function stepSave({ stepKey, stepTitle, doneChecks, onMore }) {
  const only = scopeOf(stepKey);
  return h(
    "section",
    { class: "wl-card wl-stepsave no-print", "aria-label": "Print or save this step" },
    h("h2", null, ...bi("Keep a copy of this step", "Guarda una copia de este paso")),
    h(
      "p",
      { class: "wl-field__hint" },
      `Print or save what you wrote in “${stepTitle}”. Your work is also saved on this device.`,
    ),
    workDownloads(doneChecks, { only }),
    h(
      "button",
      { type: "button", class: "st-btn st-btn--ghost st-btn--sm", onclick: onMore },
      "More print and save options",
    ),
  );
}

/** A dialog with the full panel. Rebuilt on every open so it reflects the work saved right now. */
export function openSaveDialog({ stepKey, stepTitle, doneChecks }) {
  const opener = document.activeElement;
  const dlg = h("dialog", { class: "wl-savedlg no-print", "aria-labelledby": "wlSaveTitle" });
  const close = () => {
    dlg.close();
    dlg.remove();
    opener?.focus?.();
  };
  dlg.append(
    h(
      "div",
      { class: "wl-savedlg__head" },
      h("h2", { id: "wlSaveTitle" }, ...bi("Print or save", "Imprimir o guardar")),
      h(
        "button",
        { type: "button", class: "st-btn st-btn--ghost st-btn--sm", onclick: close },
        "Close",
      ),
    ),
    savePanel({ stepKey, stepTitle, doneChecks }),
  );
  dlg.addEventListener("click", (e) => e.target === dlg && close());
  dlg.addEventListener("cancel", (e) => (e.preventDefault(), close()));
  document.body.append(dlg);
  dlg.showModal();
}

/** The always-visible button. `current()` returns { stepKey, stepTitle, doneChecks } for whatever page is showing. */
export function printFab(current) {
  return h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--primary wl-fab no-print",
      "aria-haspopup": "dialog",
      onclick: () => openSaveDialog(current()),
    },
    h("span", { "aria-hidden": "true" }, "🖨 "),
    ...bi("Print / Save", "Imprimir / Guardar"),
  );
}
