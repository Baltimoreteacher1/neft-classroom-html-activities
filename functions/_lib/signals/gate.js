// Teacher gate for the dashboard routes: the site teacher key in the x-teacher-key header, the same credential
// the class API and the review queue use. Never read from the URL, so it cannot end up in a log or a history.
import { teacherRole } from "../class-platform/store.js";
import { json } from "../http.js";

const fail = (error, status) => json({ ok: false, error }, status);

/** Null when the caller holds the site teacher key and the database is bound, else the refusing Response. */
export async function requireOwner({ request, env }) {
  if (!env.TEACHER_KEY) return fail("teacher-key-not-configured", 503);
  if ((await teacherRole(request, env, null)) !== "site") return fail("unauthorized", 401);
  if (!env.DB) return fail("backend-not-configured", 503);
  return null;
}
