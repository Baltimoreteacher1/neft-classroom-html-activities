// The two bits of markup every Learning Lab stage shares: bilingual text and the stage heading.
import { stageIcon } from "./math-studio-art.mjs";

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
/** English always; Spanish beside it, shown by the language switch. */
export const bi = (en, es) =>
  `<span class="t-en">${esc(en)}</span>${es && es !== en ? `<span class="t-es" lang="es">${esc(es)}</span>` : ""}`;

export const stageHead = (i, total, key, en, es, lead, leadEs) =>
  `<header class="ms-stagehead ms-stagehead--${key}"><span class="ms-stagehead__badge">${stageIcon(key)}</span><h2 id="h-${key}" tabindex="-1"><span class="sr-only">${bi(`Stage ${i} of ${total}:`, `Etapa ${i} de ${total}:`)} </span>${bi(en, es)}</h2><p>${bi(lead, leadEs)}</p></header>`;
