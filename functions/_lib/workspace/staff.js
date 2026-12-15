// Staff grants for the preview: time-limited access without a payment, each one recorded. The operator proves who they
// are with a secret header, not a session, and can only name a teacher who has already signed in through Connect.
import { PLANS } from "./benefits.js";
import {
  all,
  DAY,
  ensureAccount,
  equalSecret,
  fail,
  get,
  id,
  isId,
  limited,
  ok,
  onlyKeys,
  stmt,
} from "./core.js";

/** Fixed reasons, so nobody types a person's details into the audit record. */
export const REASONS = Object.freeze(["pilot", "support", "reinstatement", "test", "ended"]);
const MAX_DAYS = 366;

const audit = (db, action, grantId, reason, now, where = "") =>
  stmt(
    db,
    `INSERT INTO workspace_audit(id, action, grant_id, teacher_id, reason, logged_at)
     SELECT ?,?,id,teacher_id,?,? FROM workspace_grant WHERE id=?${where}`,
    id(),
    action,
    reason,
    now,
    grantId,
  );

export async function handleStaff(ctx, action) {
  const { db, env, request, body, now, url } = ctx;
  if (await limited(ctx, "staff", 30)) return fail("try-later", 429);
  const given = request.headers.get("X-Workspace-Staff") || "";
  if (!(await equalSecret(env, given, env.WORKSPACE_STAFF_SECRET))) return fail("forbidden", 403);
  if (request.method === "GET") {
    const teacherId = url.searchParams.get("teacherId");
    if (action !== "grants" || !isId(teacherId)) return fail("not-found", 404);
    const rows = (sql) => all(db, sql, teacherId);
    return ok({
      grants: await rows(
        "SELECT id, plan_id, granted_at, expires_at, revoked_at FROM workspace_grant WHERE teacher_id=? ORDER BY granted_at",
      ),
      audit: await rows(
        "SELECT action, grant_id, reason, logged_at FROM workspace_audit WHERE teacher_id=? ORDER BY logged_at",
      ),
    });
  }
  if (action === "grant") {
    const { teacherId, plan, days, reason } = body;
    if (
      !onlyKeys(body, ["teacherId", "plan", "days", "reason"]) ||
      !isId(teacherId) ||
      !Object.hasOwn(PLANS, plan) ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > MAX_DAYS ||
      !REASONS.includes(reason)
    )
      return fail("invalid");
    const teacher = await get(
      env.CONNECT_DB,
      "SELECT id FROM connect_adult WHERE id=? AND role='teacher'",
      teacherId,
    );
    if (!teacher) return fail("not-found", 404);
    await ensureAccount(db, teacherId, now);
    const grantId = id();
    const expiresAt = now + days * DAY;
    await db.batch([
      stmt(
        db,
        `INSERT INTO workspace_grant(id, teacher_id, source, plan_id, granted_at, expires_at)
         VALUES (?,?,'staff',?,?,?)`,
        grantId,
        teacherId,
        plan,
        now,
        expiresAt,
      ),
      audit(db, "grant", grantId, reason, now),
    ]);
    return ok({ id: grantId, expiresAt });
  }
  if (action === "revoke") {
    if (!onlyKeys(body, ["grantId", "reason"]) || !isId(body.grantId)) return fail("invalid");
    if (!REASONS.includes(body.reason)) return fail("invalid");
    // The audit row is written from the still-open grant in the same transaction, so a repeat adds neither.
    const [logged] = await db.batch([
      audit(db, "revoke", body.grantId, body.reason, now, " AND revoked_at IS NULL"),
      stmt(
        db,
        "UPDATE workspace_grant SET revoked_at=? WHERE id=? AND revoked_at IS NULL",
        now,
        body.grantId,
      ),
    ]);
    return logged.meta.changes ? ok() : fail("not-found", 404);
  }
  return fail("not-found", 404);
}
