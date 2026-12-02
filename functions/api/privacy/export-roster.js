/* GET or POST /api/privacy/export-roster  { code }   (or ?code=)
 *
 * Read-only copy of a roster's stored data as JSON: the roster rows, student_progress under that code, insight
 * snapshots and the rows linked by save code or typed name and period (the same set delete-roster removes).
 * Credential: the site teacher key in `x-teacher-key` (the roster's only credential), never the code alone.
 */
import { handler } from "../../_lib/http.js";
import { exportScope } from "../../_lib/privacy/export.js";
import { requireRosterTeacher } from "../../_lib/privacy/teacher.js";

export const onRequest = handler({
  methods: ["GET", "POST"],
  maxBodyBytes: 2048,
  async handle(context) {
    const code = context.body?.code ?? new URL(context.request.url).searchParams.get("code");
    const auth = await requireRosterTeacher(context, code);
    if (auth.error) return auth.error;
    const { tables } = await exportScope(context.env.DB, {
      type: "class",
      namespace: "roster",
      code: auth.code,
    });
    const body = {
      ok: true,
      scope: { type: "roster", code: auth.code },
      exportedAt: new Date().toISOString(),
      rowsExported: Object.values(tables).reduce((n, t) => n + t.rowCount, 0),
      tables,
    };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="roster-${auth.code}-export.json"`,
      },
    });
  },
});
