// Small pieces of markup shared by the grammar lesson, its activities and the visual activities.
import { html, icon } from "../util.js";
import { closeDash, parseStars, plain } from "./model.js";

export const en = (s) => html`<span lang="en">${closeDash(s)}</span>`;
export const starsHTML = (s) =>
  html`<span lang="en">${parseStars(closeDash(s)).map((p) => (p.on ? html`<mark>${p.t}</mark>` : p.t))}</span>`;
export const hearHTML = (I, text, { rate = "", cls = "" } = {}) =>
  html`<button
    type="button"
    class="gp-hear ${cls}"
    data-say="${plain(text)}"
    ${rate ? html`data-say-rate="${rate}"` : ""}
    aria-label="${I.S("Hear", "Escuchar")}: ${plain(text)}"
  >
    ${icon("volume")}
  </button>`;
