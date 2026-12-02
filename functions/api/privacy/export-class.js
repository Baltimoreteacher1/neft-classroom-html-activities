/* GET or POST /api/privacy/export-class  { code }   (or ?code=)
 *
 * Read-only copy of the class's stored data as JSON: every row the delete-class plan would remove
 * (functions/_lib/privacy/tables.js), table by table. Nothing is changed and no receipt is written.
 * Passcode and key hashes and recordings' audio bytes are left out (reported as omitted). Rows linked by a
 * typed name or save code (telemetry, sign-offs, game scores) are included when the same rule that delete
 * uses would find them.
 *
 * Credential: the one the class delete uses, never the class code alone: `x-class-teacher` (class passcode)
 * or `x-teacher-key` (site key). The credential travels in a header, never in the URL.
 */
import { handler } from "../../_lib/http.js";
import { exportScope } from "../../_lib/privacy/export.js";
import { requireClassTeacher } from "../../_lib/privacy/teacher.js";

export const onRequest = handler({
  methods: ["GET", "POST"],
  maxBodyBytes: 2048,
  async handle(context) {
    const code = context.body?.code ?? new URL(context.request.url).searchParams.get("code");
    const auth = await requireClassTeacher(context, code);
    if (auth.error) return auth.error;
    const { tables } = await exportScope(context.env.DB, { type: "class", code: auth.cls.code });
    const rowsExported = Object.values(tables).reduce((n, t) => n + t.rowCount, 0);
    const body = {
      ok: true,
      scope: { type: "class", code: auth.cls.code },
      exportedAt: new Date().toISOString(),
      rowsExported,
      notes: [
        "Passcode and student key hashes are not included.",
        "Recordings and pictures are listed by size (columns ending _bytes), not included.",
        "Quick student data copied from Save and Resume is included only where it can be linked to this class by its class code, save code, or typed name and period.",
      ],
      tables,
    };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Content-Disposition": `attachment; filename="class-${auth.cls.code}-export.json"`,
      },
    });
  },
});
