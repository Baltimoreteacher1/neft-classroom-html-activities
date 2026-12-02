// Review marks as markup. Every mark starts as "pending review": the truthful default, which is also what a page shows
// when the status cannot be loaded. src/review/status.js upgrades a mark only when a human record exists for the exact
// text this build ships (shared/lp-review/status.mjs holds the one rule). Nothing here can print "reviewed".
import { footerParts, markParts } from "../../../shared/lp-review/status.mjs";
import { html } from "../util.js";

const PENDING = Object.freeze({ reviewed: false, stale: false, role: "", date: "" });
const spans = (parts) =>
  parts.map((p, i) => html`${i ? " · " : ""}<span lang="${p.lang}">${p.text}</span>`);

/** A status mark for one block and one review target, e.g. reviewMark(I, "lp:cycle:m6-equivalent-expressions"). */
export const reviewMark = (I, blockId, dimension = "translation") =>
  html`<span class="lp-rv" data-lp-review="${blockId}" data-lp-dim="${dimension}" data-lp-mode="${I.mode}">${spans(markParts(dimension, PENDING, I.mode))}</span>`;

/** The lab-wide line for the footer: how many Spanish sets a person has reviewed. */
export const footerMark = (I) =>
  html`<p class="lp-rv lp-rv-foot" data-lp-review-foot data-lp-mode="${I.mode}">${spans(footerParts({ total: 0, reviewed: 0 }, I.mode))}</p>`;
