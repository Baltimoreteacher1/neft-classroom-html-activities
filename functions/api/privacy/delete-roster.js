/* POST /api/privacy/delete-roster  { code, confirm }   or   { code, studentSlug }
 *
 * Deletes a teacher roster by its join code (the code students type into Save and Resume), or one roster
 * student by their name slug (for example "jane-d"). This is the namespace the lesson engine uses: its
 * student_progress rows carry the roster code and the slug, which delete-class and delete-student (class platform
 * codes and opaque ids) cannot reach. Removes the roster rows, the student_progress rows under that code,
 * insight snapshots, and rows linked by save code or by typed name and period (lesson telemetry is blanked,
 * family sign-offs and game scores are removed). Table list: functions/_lib/privacy/tables.js ROSTER_PLAN.
 *
 * Credential: the site teacher key in `x-teacher-key`, the same one DELETE /api/roster/save uses. `confirm` must
 * repeat the roster code for a whole roster. The receipt records the roster code as a class-scope deletion and,
 * for one student, an opaque digest of the slug (never the slug).
 */
import { handler } from "../../_lib/http.js";
import { deleteRoster, deleteRosterStudent } from "../../_lib/privacy/delete.js";
import { deleteFailure, fail, requireRosterTeacher } from "../../_lib/privacy/teacher.js";

const normalise = (v) =>
  String(v ?? "")
    .toUpperCase()
    .replace(/[^A-Z2-9]/g, "");

export const onRequest = handler({
  methods: ["POST"],
  maxBodyBytes: 2048,
  async handle(context) {
    const auth = await requireRosterTeacher(context, context.body?.code);
    if (auth.error) return auth.error;
    const slug = context.body?.studentSlug;
    try {
      if (slug !== undefined) {
        if (typeof slug !== "string" || !/^[a-z0-9-]{1,40}$/.test(slug))
          return fail("invalid-student");
        const { receipt, counts } = await deleteRosterStudent(context.env.DB, {
          code: auth.code,
          slug,
          actor: "site",
        });
        return { ok: true, deleted: "student", counts, receipt };
      }
      if (normalise(context.body?.confirm) !== auth.code) return fail("confirm-mismatch");
      const { receipt, counts } = await deleteRoster(context.env.DB, {
        code: auth.code,
        actor: "site",
      });
      return { ok: true, deleted: auth.code, counts, receipt };
    } catch (error) {
      return deleteFailure(error);
    }
  },
});
