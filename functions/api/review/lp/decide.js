/* POST /api/review/lp/decide { blockId, dimension, lang?, state: "reviewed" | "needs_changes", comment?, contentHash,
 *   reviewer: { name, role, actor: "human" } }
 * One human decision on an LP lab block. contentHash is the hash of the text the reviewer read; the server refuses it
 * (409) when the block has changed since, and stamps the date itself. */
import { handler } from "../../../_lib/http.js";
import { reviewRoute } from "../../../_lib/review/endpoint.js";
import { lpApply } from "../../../_lib/review/lp-service.js";

export const onRequest = handler(
  reviewRoute({
    methods: ["POST"],
    maxBodyBytes: 4096,
    handle: ({ env, body }) => lpApply({ db: env.DB, decisions: [body ?? {}], now: Date.now() }),
  }),
);
