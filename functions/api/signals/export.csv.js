/* GET /api/signals/export.csv  — the same report as /api/signals/summary, as CSV (same query, same k-threshold,
 * same teacher key header). */
import { handler, JSON_HEADERS, json } from "../../_lib/http.js";
import { requireOwner } from "../../_lib/signals/gate.js";
import { reportCsv } from "../../_lib/signals/report.js";
import { loadReport, parseQuery } from "../../_lib/signals/report-query.js";

export const onRequest = handler({
  methods: ["GET"],
  rateLimit: { max: 20, windowMs: 60_000 },
  async handle(context) {
    const denied = await requireOwner(context);
    if (denied) return denied;
    const query = parseQuery(new URL(context.request.url).searchParams);
    if (query.error) return json({ ok: false, error: query.error }, 400);
    const { report } = await loadReport(context.env.DB, query);
    return new Response(reportCsv(report), {
      headers: {
        ...JSON_HEADERS,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="activity-signals.csv"',
      },
    });
  },
});
