// A teacher invites one guardian, by Google email, to one student in one class. The email itself is never stored.
import { audit, realStudents, requireMember } from "./access.js";
import { all, error, hash, isId, privateHash, randomToken, stmt } from "./core.js";

const DAYS = 14;
export async function inviteGuardian(ctx) {
  const { db, env, body, now } = ctx;
  if (!(ctx.features.family && ctx.features.realStudents)) return error("family-off", 403);
  const { classroom: room, learner } = await requireMember(ctx, body.classroomId, body.learnerId);
  if (!realStudents(ctx, room.dataMode)) return error("made-up-only", 403);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return error("invalid-email");
  const emailHash = await privateHash(env, "connect-email", email);
  const code = `F-${randomToken(24)}`;
  const expiresAt = now + DAYS * 86_400_000;
  await db.batch([
    stmt(
      db,
      "UPDATE connect_invite SET revoked_at=? WHERE kind='family' AND classroom_id=? AND learner_id=? AND email_hash=? AND revoked_at IS NULL",
      now,
      room.id,
      learner.id,
      emailHash,
    ),
    stmt(
      db,
      "INSERT INTO connect_invite(code_hash,kind,classroom_id,learner_id,email_hash,remaining,expires_at) VALUES (?,'family',?,?,?,1,?)",
      await hash(code),
      room.id,
      learner.id,
      emailHash,
      expiresAt,
    ),
    audit(ctx, "guardian-invited", learner.id, room.orgId),
  ]);
  return { ok: true, code, expiresAt, alias: learner.alias };
}

export async function guardians(ctx) {
  const query = ctx.url.searchParams;
  const { classroom, learner } = await requireMember(
    ctx,
    query.get("classroomId"),
    query.get("learnerId"),
  );
  const rows = await all(
    ctx.db,
    "SELECT family_id AS id FROM connect_family_link WHERE classroom_id=? AND learner_id=?",
    classroom.id,
    learner.id,
  );
  return { guardians: rows };
}

export async function removeGuardian(ctx) {
  const { db, body, now } = ctx;
  const { classroom: room, learner } = await requireMember(ctx, body.classroomId, body.learnerId);
  if (!isId(body.familyId)) return error("unavailable", 404);
  await db.batch([
    stmt(
      db,
      `UPDATE connect_invite SET revoked_at=? WHERE kind='family' AND classroom_id=? AND learner_id=? AND revoked_at IS NULL
         AND email_hash=(SELECT email_hash FROM connect_adult WHERE id=?)`,
      now,
      room.id,
      learner.id,
      body.familyId,
    ),
    stmt(
      db,
      "DELETE FROM connect_family_link WHERE classroom_id=? AND learner_id=? AND family_id=?",
      room.id,
      learner.id,
      body.familyId,
    ),
    audit(ctx, "guardian-removed", learner.id, room.orgId),
  ]);
  return { ok: true };
}
