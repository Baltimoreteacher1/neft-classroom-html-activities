/* POST /api/review/lp/import { decisions: [{ blockId, dimension, lang?, state, comment?, contentHash, reviewer }] }
 * A batch of decisions read from a reviewed CSV (the page validates the file row by row first). All or none; each
 * decision is checked against the block's current hash and a human reviewer, exactly as /lp/decide does. */
import { handler } from "../../../_lib/http.js";
import { allowFields, reviewRoute } from "../../../_lib/review/endpoint.js";
import { lpApply } from "../../../_lib/review/lp-service.js";

export const onRequest = handler(
  reviewRoute({
    methods: ["POST"],
    maxBodyBytes: 200_000,
    handle({ env, body }) {
      allowFields(body ?? {}, ["decisions"]);
      return lpApply({ db: env.DB, decisions: body?.decisions, now: Date.now(), kind: "bulk" });
    },
  }),
);
