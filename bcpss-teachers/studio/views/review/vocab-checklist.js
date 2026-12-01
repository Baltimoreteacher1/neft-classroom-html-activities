// Vocabulary-specific review checklist, layered on the existing Review Queue. A unit_studio block
// carries a unit's whole vocabulary set (and its mentor sentences, scaffolds, etc.) under ONE
// `language_qa` dimension (see shared/content-schema/v2.mjs) — there is no per-term block, by design
// (vocab-studio.js: "Vocabulary has no review record of its own: it carries its unit's state.").
// This panel does not add a dimension or touch the server: it gates the SAME /api/review/decide call
// the generic decision form already makes, behind four vocabulary-specific attestations, so a
// reviewer cannot approve a unit's vocabulary without having actually checked all four things the
// brief asks for. "Picture suitable" is judged here as content fit, not WCAG accessibility (the
// `accessibility` dimension stays for the block's screen-reader/contrast concerns), so all four
// checks write through `language_qa`.
import registry from "../../../../shared/flags/registry.js";
import { h } from "../../core/dom.js";
import { api, explain, setKey } from "./api.js";
import { reviewerPayload } from "./gate.js";

export const VOCAB_REVIEW_FLAG_KEY = "bcpss_vocab_review_checklist";

/** Flag on (default true): registry > local override (tests only) > the flag's own default. */
export function vocabReviewChecklistEnabled(overrideDefault) {
  if (typeof overrideDefault === "boolean") return overrideDefault;
  return registry.flags.find((f) => f.key === VOCAB_REVIEW_FLAG_KEY)?.default === true;
}

export const VOCAB_CHECKS = Object.freeze([
  ["definition", "Definition is accurate"],
  ["example", "Example sentence is correct"],
  ["cognate", "Cognate or false-friend note is correct"],
  ["picture", "Picture (or diagrammed visual) is suitable"],
]);

/** True only once every vocabulary check is attested. */
export function canApproveVocab(checked) {
  return VOCAB_CHECKS.every(([key]) => checked?.[key] === true);
}

/** The fixed attestation text recorded as the decision comment — never free text standing in for a check. */
export function vocabChecklistComment(checked) {
  const done = VOCAB_CHECKS.filter(([key]) => checked?.[key] === true).map(([, label]) => label);
  return `Vocabulary checklist confirmed: ${done.join("; ")}.`;
}

/**
 * Rendered only for a unit_studio block, and only when the `bcpss_vocab_review_checklist` flag is
 * on. `detail` is the /api/review/block/<id> response; `reload` re-fetches it. Always returns a
 * Node (an empty one when not applicable), since the caller passes this straight into the native
 * `Element.replaceChildren`, which rejects `null`. `flagOverride` is for tests only.
 */
export function vocabChecklistPanel(detail, reload, flagOverride) {
  if (detail?.block?.kind !== "unit_studio") return h("span");
  if (!vocabReviewChecklistEnabled(flagOverride)) return h("span");
  const checked = Object.fromEntries(VOCAB_CHECKS.map(([key]) => [key, false]));
  const note = h("p", { role: "status", class: "st-rv-hint" });
  const approve = h(
    "button",
    { class: "st-btn st-btn-primary", type: "button", disabled: "disabled" },
    "Approve vocabulary (all four confirmed)",
  );

  const refreshApprove = () => {
    approve.disabled = !canApproveVocab(checked);
  };

  const boxes = VOCAB_CHECKS.map(([key, label]) => {
    const id = `st-rv-vocab-${key}`;
    const box = h("input", { type: "checkbox", id });
    box.addEventListener("change", () => {
      checked[key] = box.checked;
      refreshApprove();
    });
    return h("p", { class: "st-field" }, box, h("label", { for: id }, label));
  });

  approve.addEventListener("click", async () => {
    if (!canApproveVocab(checked)) return;
    const body = {
      blockId: detail.block.id,
      dimension: "language_qa",
      state: "reviewed",
      reviewer: reviewerPayload(),
      comment: vocabChecklistComment(checked),
    };
    const res = await api("/api/review/decide", { method: "POST", body });
    if (res.status === 401) {
      setKey("");
      return reload();
    }
    if (!res.ok)
      return note.replaceChildren(h("span", { class: "st-rv-fail", role: "alert" }, explain(res)));
    note.replaceChildren("Vocabulary approved.");
    reload();
  });

  return h(
    "section",
    { class: "st-rv-panel st-rv-form", "aria-labelledby": "st-rv-vocab-h" },
    h("h2", { id: "st-rv-vocab-h" }, "Vocabulary review checklist"),
    h(
      "p",
      { class: "st-rv-hint" },
      "This unit's vocabulary set is approved as a whole, through the Language check above. All four boxes must be checked before Approve enables — ticking the box is the record that a person actually looked, not a formality.",
    ),
    ...boxes,
    h("div", { class: "st-rv-actions" }, approve),
    note,
  );
}
