// Spanish review status of family-facing string sets (workstream D owns this file).
// CONTRACT (docs/teach-back-echo-contracts.md §4): reads data.spanishReview (tools/lp/data/spanish-review.json).
//   reviewStatusLine(data, setId) -> one short line for a page: "Spanish: draft, awaiting native-speaker review", or
//                                     "Spanish reviewed by <role>, <date>" once a reviewer has recorded the set.
//   reviewStatusTable(data)       -> the table of every set for /about/how-we-make-this/.
// Strings: tools/lp/data/i18n/spanish-review.json (sr.*). The shape is checked by gate G-16 (tools/lp/gates/spanish.mjs).
import { html, t } from "./util.mjs";

const reviewed = (s) => s?.status === "reviewed" && s.reviewer && s.date;

/** One status line. An unknown set id renders as draft: never claim a review the file does not record. */
export function reviewStatusLine(data, setId) {
  const s = data?.spanishReview?.sets?.[setId];
  if (reviewed(s))
    return html`<p class="muted sr-line" data-review-set="${setId}">${t("sr.reviewedBy", "Spanish reviewed by")} ${s.reviewer}, <time datetime="${s.date}">${s.date}</time></p>`;
  return html`<p class="muted sr-line" data-review-set="${setId}">${t("sr.draft", "Spanish: draft, awaiting native-speaker review")}</p>`;
}

/** Every set, in file order: label (English and Spanish), status, reviewer role, date. */
export function reviewStatusTable(data) {
  const sets = Object.entries(data?.spanishReview?.sets || {});
  if (!sets.length) return "";
  const rows = sets.map(([id, s]) => {
    const ok = reviewed(s);
    return html`<tr data-review-set="${id}">
<th scope="row"><span lang="en">${s.label?.en || id}</span><br><span lang="es">${s.label?.es || ""}</span></th>
<td>${ok ? t("sr.status.reviewed", "Reviewed") : t("sr.status.draft", "Draft, awaiting review")}</td>
<td>${ok ? s.reviewer : t("sr.none", "Not yet")}</td>
<td>${ok ? html`<time datetime="${s.date}">${s.date}</time>` : "—"}</td>
</tr>`;
  });
  return html`<div class="table-wrap"><table class="sr-table">
<caption>${t("sr.caption", "Spanish review status of the family pages. A native-speaking reviewer records each review; no Spanish is marked reviewed by software.")}</caption>
<thead><tr><th scope="col">${t("sr.th.set", "Pages")}</th><th scope="col">${t("sr.th.status", "Spanish")}</th><th scope="col">${t("sr.th.reviewer", "Reviewed by")}</th><th scope="col">${t("sr.th.date", "Date")}</th></tr></thead>
<tbody>${rows}</tbody>
</table></div>`;
}
