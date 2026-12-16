// A family's own learning profiles. The family account (a verified Google sign-in) owns a 'home' group; each child in it
// has a login name and PIN like any student, so a child never needs an email address.
import { audit, cleanLine, deny } from "./access.js";
import { all, error, get, hash, id, isId, stmt } from "./core.js";
import { guardKey, insertCredential, joinClass, newCredential, validAlias } from "./credentials.js";
import { deleteLearners, exportLearner } from "./purge.js";

/** Bump when the words a guardian agrees to change (shared/accounts/consent.js shows them); old consents stay on file. */
export const CONSENT_VERSION = "2026-12-16";
const GRADES = new Set(["K-2", "3-5", "6-8"]);
const MAX_CHILDREN = 8;
const ok = (value = {}) => ({ ok: true, ...value });

function requireFamily(ctx) {
  if (ctx.session?.role !== "family") deny("unauthorized", 401);
  return ctx.session.subjectId;
}
const homeFor = (db, familyId, band) =>
  get(
    db,
    "SELECT id FROM connect_classroom WHERE teacher_id=? AND kind='home' AND grade_band=? AND archived_at IS NULL",
    familyId,
    band,
  );

export async function familyHome(ctx) {
  const familyId = requireFamily(ctx);
  const children = await all(
    ctx.db,
    `SELECT l.id,l.alias,l.preferences,c.login_id AS loginId,h.grade_band AS gradeBand,1 AS own FROM connect_learner l
       JOIN connect_classroom h ON h.id=l.home_classroom_id AND h.kind='home' AND h.teacher_id=?1 AND h.archived_at IS NULL
       JOIN connect_credential c ON c.learner_id=l.id
     UNION ALL
     SELECT l.id,l.alias,l.preferences,NULL,MIN(c.grade_band),0 FROM connect_family_link f JOIN connect_learner l ON l.id=f.learner_id
       JOIN connect_classroom c ON c.id=f.classroom_id AND c.archived_at IS NULL WHERE f.family_id=?1 GROUP BY l.id
     ORDER BY 2`,
    familyId,
  );
  return {
    consentVersion: CONSENT_VERSION,
    children: children.map((row) => ({
      ...row,
      own: Boolean(row.own),
      preferences: JSON.parse(row.preferences || "{}"),
    })),
  };
}

/** POST family/children {alias, gradeBand, lang, consent: version}. No consent, no profile, and nothing is stored. */
export async function addChild(ctx) {
  const familyId = requireFamily(ctx);
  const { db, env, body, now } = ctx;
  if (body.consent !== CONSENT_VERSION) return error("consent-needed", 403);
  const alias = cleanLine(body.alias, 30);
  if (!validAlias(alias)) return error("invalid-alias");
  if (!GRADES.has(body.gradeBand)) return error("invalid-classroom");
  const { n } = await get(
    db,
    "SELECT COUNT(*) AS n FROM connect_learner l JOIN connect_classroom h ON h.id=l.home_classroom_id WHERE h.teacher_id=? AND h.kind='home'",
    familyId,
  );
  if (n >= MAX_CHILDREN) return error("class-full", 409);
  const home = await homeFor(db, familyId, body.gradeBand);
  const homeId = home?.id ?? id();
  const learnerId = id();
  const credential = await newCredential(env, now, learnerId);
  await db.batch([
    ...(home
      ? []
      : [
          stmt(
            db,
            "INSERT INTO connect_classroom(id,teacher_id,name,grade_band,created_at,kind) VALUES (?,?,'Home',?,?,'home')",
            homeId,
            familyId,
            body.gradeBand,
            now,
          ),
        ]),
    stmt(
      db,
      "INSERT INTO connect_learner(id,alias,home_classroom_id,created_at,preferences) VALUES (?,?,?,?,?)",
      learnerId,
      alias,
      homeId,
      now,
      JSON.stringify({ band: body.gradeBand, lang: body.lang === "es" ? "es" : "en" }),
    ),
    stmt(
      db,
      "INSERT INTO connect_membership(classroom_id,learner_id,joined_at) VALUES (?,?,?)",
      homeId,
      learnerId,
      now,
    ),
    insertCredential(db, credential.values),
    stmt(
      db,
      "INSERT INTO connect_consent(id,adult_id,learner_id,kind,version,granted_at) VALUES (?,?,?,'guardian',?,?)",
      id(),
      familyId,
      learnerId,
      CONSENT_VERSION,
      now,
    ),
    audit(ctx, "child-added", learnerId),
  ]);
  return ok({ cards: [{ learnerId, alias, loginId: credential.loginId, pin: credential.pin }] });
}

/** Only a child in this family's own home group. A child linked by a teacher is the school's account. */
async function ownChild(ctx, learnerId) {
  const familyId = requireFamily(ctx);
  const row = isId(learnerId)
    ? await get(
        ctx.db,
        `SELECT l.id,l.alias,c.login_id AS loginId FROM connect_learner l JOIN connect_credential c ON c.learner_id=l.id
         JOIN connect_classroom h ON h.id=l.home_classroom_id WHERE l.id=? AND h.kind='home' AND h.teacher_id=?`,
        learnerId,
        familyId,
      )
    : null;
  return row ?? deny("learner-unavailable");
}

export async function changeChild(ctx) {
  const child = await ownChild(ctx, ctx.body.learnerId);
  const { db, env, now } = ctx;
  if (ctx.body.action === "reset") {
    const { pin, values } = await newCredential(env, now, child.id);
    await db.batch([
      stmt(
        db,
        "UPDATE connect_credential SET pin_hash=?,must_change=1,updated_at=? WHERE learner_id=?",
        values[2],
        now,
        child.id,
      ),
      stmt(db, "DELETE FROM connect_session WHERE role='student' AND subject_id=?", child.id),
      stmt(
        db,
        "DELETE FROM connect_pin_guard WHERE login_hash=?",
        await guardKey(env, child.loginId),
      ),
      audit(ctx, "child-pin-reset", child.id),
    ]);
    return ok({
      cards: [{ learnerId: child.id, alias: child.alias, loginId: child.loginId, pin }],
    });
  }
  if (ctx.body.action === "delete") {
    // Withdrawing consent deletes the work with it.
    await deleteLearners(db, [child.id]);
    await audit(ctx, "child-deleted", child.id).run();
    return ok();
  }
  return error("unavailable", 404);
}

export async function exportChild(ctx) {
  const child = await ownChild(ctx, ctx.url.searchParams.get("learnerId"));
  await audit(ctx, "child-exported", child.id).run();
  return exportLearner(ctx.db, child.id);
}

/** POST family/join {learnerId, code}: ask a teacher to add this child. The teacher still has to accept. */
export async function joinTeacher(ctx) {
  const child = await ownChild(ctx, ctx.body.learnerId);
  return joinClass({ ...ctx, session: { ...ctx.session, role: "student", subjectId: child.id } });
}

/** POST family/link {code}: a teacher's private one-time invitation for a child already in their class. */
export async function linkChild(ctx) {
  const familyId = requireFamily(ctx);
  const { db, body, now } = ctx;
  const code = cleanLine(body.code, 60);
  if (!/^F-[A-Za-z0-9_-]{32}$/.test(code)) return error("invalid-code", 401);
  const codeHash = await hash(code);
  const claim = id();
  const [used] = await db.batch([
    stmt(
      db,
      `UPDATE connect_invite SET remaining=remaining-1,last_claim=? WHERE code_hash=? AND kind='family' AND remaining>0
         AND revoked_at IS NULL AND expires_at>? AND email_hash=(SELECT email_hash FROM connect_adult WHERE id=? AND role='family')
         AND EXISTS(SELECT 1 FROM connect_classroom c WHERE c.id=classroom_id AND c.archived_at IS NULL)`,
      claim,
      codeHash,
      now,
      familyId,
    ),
    stmt(
      db,
      `INSERT OR IGNORE INTO connect_family_link(classroom_id,family_id,learner_id)
       SELECT classroom_id,?,learner_id FROM connect_invite WHERE code_hash=? AND last_claim=?`,
      familyId,
      codeHash,
      claim,
    ),
  ]);
  if (!used.meta.changes) return error("invalid-code", 401);
  await audit(ctx, "family-linked").run();
  return ok();
}
