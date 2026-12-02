/* GET /api/review/lp/queue?group=&dimension=&lang=&state=pending|reviewed|all&limit=&offset=
 * LP lab blocks with each target's state, reviewer and age. Teacher gate: x-teacher-key (functions/_lib/review/endpoint.js). */
import { handler } from "../../../_lib/http.js";
import { reviewRoute } from "../../../_lib/review/endpoint.js";
import { lpQueue } from "../../../_lib/review/lp-service.js";

export const onRequest = handler(
  reviewRoute({
    methods: ["GET"],
    handle: ({ request, env }) =>
      lpQueue({ db: env.DB, params: new URL(request.url).searchParams, now: Date.now() }),
  }),
);
