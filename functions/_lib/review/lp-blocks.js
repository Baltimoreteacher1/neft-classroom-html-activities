// LP lab blocks for the review workflow. A block is one reviewable unit of the lab (a Learning Cycle lesson, a set of
// Spanish strings, the family page). The registry is generated (tools/generate-lp-review-registry.mjs) and holds each
// block's content hash; nothing here reads a client value. Reuses the BCPSS block shape, so decide() and the log work as is.
import { emptyReview } from "../../../shared/content-schema/v2.mjs";
import { LP_REVIEW_BLOCKS } from "../../../shared/lp-review/registry.generated.js";

export const LP_ID_RE = /^lp:[a-z0-9]+:[a-z0-9][a-z0-9-]{0,63}$/;
export const isLpId = (id) => typeof id === "string" && LP_ID_RE.test(id);

const BY_ID = new Map(LP_REVIEW_BLOCKS.map((e) => [e.id, e]));
export const lpEntry = (id) => BY_ID.get(id) || null;
export const lpEntries = () => LP_REVIEW_BLOCKS;

/** What the hash covers: the descriptor, whose digest covers every Spanish string, its English and (for lessons) the rest of the file. */
export const descriptorOf = (e) => ({
  kind: "lp-review-block/1",
  id: e.id,
  title: e.title,
  count: e.count,
  digest: e.digest,
});

/** A schema-v2 block for decide() and the overlay, or null when the id names nothing. */
export function loadLpBlock(id) {
  const e = BY_ID.get(id);
  if (!e) return null;
  return {
    block: {
      schemaVersion: 2,
      kind: "lp_lab",
      id: e.id,
      content: descriptorOf(e),
      provenance: {
        origin: "authored",
        generator: null,
        generatedAt: null,
        sourceRefs: [],
        version: 1,
        supersedes: null,
        contentHash: e.hash,
      },
      review: emptyReview(["es"]),
      targets: e.targets,
    },
    unit: { id: e.group, grade: "", subject: e.subject },
  };
}
