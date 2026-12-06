// Upgrades the review marks on the page from the public status endpoint. A mark says "reviewed" only when
//   - GET /api/review/lp/status has a human record for this block and target,
//   - that record's reviewedHash equals the hash of the registry this page was built with, and
//   - the role and date are well formed (shared/lp-review/status.mjs claimFor).
// A failed request, an old record or a changed text leaves the mark on "pending review".
import { LP_REVIEW_BLOCKS } from "../../../shared/lp-review/registry.generated.js";
import { claimFor, footerParts, markParts, tally } from "../../../shared/lp-review/status.mjs";

const ENDPOINT = "/api/review/lp/status";
const BY_ID = new Map(LP_REVIEW_BLOCKS.map((e) => [e.id, e]));
const TTL_MS = 5 * 60_000;
let cached = null;
let watching = false;
let queued = false;

/** The status payload's `blocks`, or null on any failure. One request per five minutes. */
export function loadStatus(fetcher = globalThis.fetch) {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.promise;
  const promise = Promise.resolve()
    .then(() => fetcher(ENDPOINT, { headers: { Accept: "application/json" } }))
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => (data?.ok && data.blocks && typeof data.blocks === "object" ? data.blocks : null))
    .catch(() => null);
  cached = { at: Date.now(), promise };
  promise.then((blocks) => {
    if (!blocks && cached?.promise === promise) cached = null;
  });
  return promise;
}

function paint(el, parts, reviewed) {
  el.replaceChildren(
    ...parts.flatMap((p, i) => {
      const span = Object.assign(document.createElement("span"), { textContent: p.text });
      span.lang = p.lang;
      return i ? [document.createTextNode(" · "), span] : [span];
    }),
  );
  el.dataset.lpState = reviewed ? "reviewed" : "pending";
}

/** Upgrade every mark under `root`. Safe to call repeatedly; each mark is handled once per render. */
export async function upgradeMarks(root = document, blocks) {
  const marks = [...root.querySelectorAll("[data-lp-review]:not([data-lp-done]), [data-lp-review-foot]:not([data-lp-done])")];
  if (!marks.length) return;
  for (const m of marks) m.dataset.lpDone = "1";
  const status = blocks === undefined ? await loadStatus() : blocks;
  if (!status) return;
  for (const el of marks) {
    const mode = el.dataset.lpMode || "en";
    if ("lpReviewFoot" in el.dataset) {
      paint(el, footerParts(tally(LP_REVIEW_BLOCKS, status), mode), false);
      continue;
    }
    const entry = BY_ID.get(el.dataset.lpReview);
    const dimension = el.dataset.lpDim || "translation";
    const lang = dimension === "translation" ? "es" : "";
    const rec = status[entry?.id]?.targets?.find((t) => t.dimension === dimension && (t.lang || "") === lang);
    const claim = claimFor(rec, entry?.hash);
    paint(el, markParts(dimension, claim, mode), claim.reviewed);
  }
}

/** Start watching the page: marks added by later renders are upgraded too. Called once from the shell. */
export function watchReviewMarks() {
  if (watching || typeof document === "undefined") return;
  watching = true;
  const run = () => {
    queued = false;
    upgradeMarks(document);
  };
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    (globalThis.requestAnimationFrame ?? setTimeout)(run);
  }).observe(document.body, { childList: true, subtree: true });
  run();
}
