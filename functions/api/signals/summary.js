/* GET /api/signals/summary?days=7|28|90&sort=completion-asc|completion-desc|hints-desc|quit-desc|starts-desc
 *     [&granularity=week]   (the weekly archive, up to a year)
 * Owner dashboard data, gated by the site teacher key (x-teacher-key). Activities and days below the k-threshold
 * are left out and reported only as a count (functions/_lib/signals/report.js). */
import { handler, json } from "../../_lib/http.js";
import { requireOwner } from "../../_lib/signals/gate.js";
import { loadReport, parseQuery } from "../../_lib/signals/report-query.js";

export const onRequest = handler({
  methods: ["GET"],
  rateLimit: { max: 30, windowMs: 60_000 },
  async handle(context) {
    const denied = await requireOwner(context);
    if (denied) return denied;
    const query = parseQuery(new URL(context.request.url).searchParams);
    if (query.error) return json({ ok: false, error: query.error }, 400);
    const { report, missing } = await loadReport(context.env.DB, query);
    return json({
      ok: true,
      available: !missing,
      days: query.days,
      granularity: query.granularity,
      sort: query.sort,
      ...report,
    });
  },
});
