/* GET /api/review/lp/status — what a public label on an LP lab page may say: per block its content hash and, per
 * target (Spanish, language check, ...), the state, the reviewer's ROLE and the date. No names, no comments, no
 * content, so it needs no key and is cached for five minutes. The page compares reviewedHash with its own built-in
 * hash and shows "Reviewed" only when they are equal; when this cannot be reached the page says "pending review". */
import { handler, json } from "../../../_lib/http.js";
import { reviewRoute } from "../../../_lib/review/endpoint.js";
import { lpStatus } from "../../../_lib/review/lp-service.js";
import { isMissingTable } from "../../../_lib/review/store.js";

const CACHE = { "Cache-Control": "public, max-age=300, stale-while-revalidate=60" };

export const onRequest = handler(
  reviewRoute({
    methods: ["GET"],
    open: true,
    rateLimit: { max: 120, ipMax: 600, windowMs: 60_000 },
    async handle({ env }) {
      try {
        return json(await lpStatus({ db: env.DB }), 200, CACHE);
      } catch (err) {
        if (isMissingTable(err))
          return json({ ok: true, available: false, blocks: {} }, 200, CACHE);
        throw err;
      }
    },
  }),
);
