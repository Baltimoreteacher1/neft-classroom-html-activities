// Pieces every family game shares: buttons, listen buttons, a picture card and whose turn it is.
import { html, icon } from "../../util.js";

export const pickOne = (list, not) => {
  const pool = list.length > 1 ? list.filter((x) => x !== not) : list;
  return pool[Math.floor(Math.random() * pool.length)];
};
export const btn = (action, label, cls = "") =>
  html`<button type="button" class="btn ${cls}" data-fpl="${action}">${label}</button>`;
export const hear = (I, [en, es]) => html`<span class="fpl-hear no-print">
  <button type="button" class="ghost small" data-say="${en}" aria-label="${I.S(`Hear in English: ${en}`, `Escuchar en inglés: ${en}`)}">${icon("volume")} EN</button>
  <button type="button" class="ghost small" data-say-es="${es}" aria-label="${I.S(`Hear in Spanish: ${es}`, `Escuchar en español: ${es}`)}">${icon("volume")} ES</button>
</span>`;
export const word = (I, c) => I.TARGET(c.en, c.es);
export const big = (I, c) =>
  html`<div class="fpl-card"><span class="fpl-card-pic" aria-hidden="true">${c.pic}</span><strong lang="en">${word(I, c)}</strong></div>`;
/** Who holds the device now. The child leads the first round; the two trade places every round. */
export const who = (I, child) =>
  html`<p class="fpl-who ${child ? "is-child" : "is-grown"}">${child ? I.T("Child’s turn", "Turno del niño o la niña") : I.T("Grown-up’s turn", "Turno del adulto")}</p>`;
