// Review banner: says plainly that text needs a teacher's review before students see it. It can never say
// "reviewed": a reviewed claim must come from the review pipeline (shared/lp-review/status.mjs claimFor) and be
// passed in as `claim`. Machine-assisted Spanish is always shown as a draft.
import { markParts } from "../../../../shared/lp-review/labels.mjs";
import { html, raw, toHtml } from "../../util.js";
import { reviewMark } from "../../review/mark.js";

/**
 * renderReviewBannerHTML({ I, detail?, blockId?, claim?, actionLabel? })
 *   claim: the { reviewed, role, date } object claimFor() returns. Omit it: the banner reads "Teacher review required".
 *   blockId: when given, a review mark for that block's Spanish is shown too.
 *   actionLabel: { en, es } adds one button (data-act="review") for the caller to wire.
 */
export function renderReviewBannerHTML({ I, detail, blockId, claim, actionLabel } = {}) {
  const reviewed = Boolean(claim?.reviewed && claim.role && claim.date);
  const head = reviewed
    ? raw(markParts("language_qa", claim, I.mode).map((p) => `<span lang="${p.lang}">${p.text}</span>`).join(" · "))
    : I.T("Teacher review required", "Se requiere revisión del docente");
  const body =
    detail ??
    (reviewed
      ? null
      : I.T(
          "This was drafted for you. Students will not see it until you read it and approve it.",
          "Esto se redactó para usted. Los estudiantes no lo verán hasta que usted lo lea y lo apruebe.",
        ));
  return toHtml(
    html`<aside class="lp-review-banner" data-state="${reviewed ? "reviewed" : "pending"}" role="note" aria-label="${I.S("Review status", "Estado de revisión")}">
      <p class="lp-review-banner__head"><strong>${head}</strong></p>
      ${body ? html`<p class="lp-review-banner__body">${body}</p>` : ""}
      ${blockId ? html`<p class="lp-review-banner__mark">${reviewMark(I, blockId)}</p>` : ""}
      ${actionLabel ? html`<button type="button" class="btn btn-secondary small" data-act="review">${I.T(actionLabel.en, actionLabel.es)}</button>` : ""}
    </aside>`,
  );
}

/** wireReviewBanner(root, { onReview }) -> { destroy }. */
export function wireReviewBanner(root, { onReview } = {}) {
  const on = (e) => {
    const btn = e.target.closest?.('[data-act="review"]');
    if (btn && root.contains(btn)) onReview?.(e);
  };
  root.addEventListener("click", on);
  return { destroy: () => root.removeEventListener("click", on) };
}
