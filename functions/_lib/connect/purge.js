// The one place that deletes or exports people and classes. Order matters: D1 enforces the foreign keys.
import { all, get, run, stmt } from "./core.js";

const marks = (list) => list.map(() => "?").join(",");

/** Everything kept about these learners. Child rows go through ON DELETE CASCADE; the rest is listed here. */
export function learnerDeletes(db, ids) {
  if (!ids.length) return [];
  const within = `IN (${marks(ids)})`;
  return [
    stmt(db, `DELETE FROM connect_session WHERE role='student' AND subject_id ${within}`, ...ids),
    stmt(db, `DELETE FROM connect_consent WHERE learner_id ${within}`, ...ids),
    // Cascades: family links, one-time cards, and Connect progress.
    stmt(db, `DELETE FROM connect_membership WHERE learner_id ${within}`, ...ids),
    // Cascades: credential, work, evidence, groups, join requests, recipients, submissions and feedback.
    stmt(db, `DELETE FROM connect_learner WHERE id ${within}`, ...ids),
  ];
}

/** Batches keep each statement under D1's bound-parameter limit. */
export async function deleteLearners(db, ids) {
  for (let i = 0; i < ids.length; i += 80) await db.batch(learnerDeletes(db, ids.slice(i, i + 80)));
  return ids.length;
}

/** A class, and the learners whose accounts belong to it. A learner whose home is another class only leaves this one. */
export async function deleteClassroom(db, classroomId) {
  const learners = await all(
    db,
    "SELECT id FROM connect_learner WHERE home_classroom_id=?",
    classroomId,
  );
  await deleteLearners(
    db,
    learners.map((row) => row.id),
  );
  await db.batch([
    stmt(db, "DELETE FROM connect_invite WHERE classroom_id=?", classroomId),
    stmt(db, "DELETE FROM connect_membership WHERE classroom_id=?", classroomId),
    stmt(db, "DELETE FROM connect_assignment WHERE classroom_id=?", classroomId),
    stmt(db, "DELETE FROM connect_classroom WHERE id=?", classroomId),
  ]);
  return learners.length;
}

export async function exportLearner(db, learnerId) {
  const learner = await get(
    db,
    `SELECT l.id,l.alias,l.created_at AS createdAt,l.preferences,c.login_id AS loginName,c.status,c.last_active_at AS lastActiveAt
     FROM connect_learner l LEFT JOIN connect_credential c ON c.learner_id=l.id WHERE l.id=?`,
    learnerId,
  );
  if (!learner) return null;
  const list = (sql) => all(db, sql, learnerId);
  const [classes, work, evidence, submissions, feedback, consents, groups, guardians] =
    await Promise.all([
      list(`SELECT c.name,c.section,c.grade_band AS gradeBand,m.joined_at AS joinedAt FROM connect_membership m
          JOIN connect_classroom c ON c.id=m.classroom_id WHERE m.learner_id=?`),
      list(
        "SELECT item_key AS item,value,previous,updated_at AS updatedAt FROM connect_work WHERE learner_id=? AND value IS NOT NULL",
      ),
      list(`SELECT activity_id AS activity,domain,attempts,correct,total,completed_at AS completedAt,updated_at AS updatedAt
          FROM connect_evidence WHERE learner_id=?`),
      list(`SELECT s.id,a.title,s.attempt,s.response,s.work,s.submitted_at AS submittedAt,s.status FROM connect_submission s
          JOIN connect_assignment a ON a.id=s.assignment_id WHERE s.learner_id=? ORDER BY s.submitted_at`),
      list(`SELECT f.submission_id AS submissionId,f.body,f.rubric,f.decision,f.created_at AS createdAt FROM connect_feedback f
          JOIN connect_submission s ON s.id=f.submission_id WHERE s.learner_id=? ORDER BY f.created_at`),
      list(
        "SELECT kind,version,granted_at AS grantedAt,withdrawn_at AS withdrawnAt FROM connect_consent WHERE learner_id=?",
      ),
      list(
        "SELECT g.name FROM connect_group_member m JOIN connect_group g ON g.id=m.group_id WHERE m.learner_id=?",
      ),
      list("SELECT COUNT(*) AS n FROM connect_family_link WHERE learner_id=?"),
    ]);
  return {
    learner,
    classes,
    work,
    evidence,
    submissions,
    feedback,
    consents,
    groups,
    guardianLinks: guardians[0].n,
  };
}

const DAY = 86_400_000;
/** Deletes what is past its time. Safe to run twice. Runs at most once a day, when a teacher signs in, or by the owner. */
export async function sweep(db, now) {
  const stale = await all(
    db,
    `SELECT l.id FROM connect_learner l JOIN connect_credential c ON c.learner_id=l.id
     JOIN connect_classroom r ON r.id=l.home_classroom_id LEFT JOIN connect_org o ON o.id=r.org_id
     WHERE COALESCE(c.last_active_at,l.created_at) < ?1 - COALESCE(o.retention_days,400)*${DAY} LIMIT 400`,
    now,
  );
  await deleteLearners(
    db,
    stale.map((row) => row.id),
  );
  const closed = await all(
    db,
    // Not while a student whose account lives here still uses it in another class.
    `SELECT c.id FROM connect_classroom c WHERE c.archived_at IS NOT NULL AND c.archived_at<?1 AND NOT EXISTS(
       SELECT 1 FROM connect_learner l JOIN connect_credential k ON k.learner_id=l.id
       WHERE l.home_classroom_id=c.id AND k.last_active_at>=?1) LIMIT 10`,
    now - 365 * DAY,
  );
  for (const { id } of closed) await deleteClassroom(db, id);
  await db.batch([
    stmt(db, "DELETE FROM connect_join_request WHERE expires_at<=?", now),
    stmt(db, "DELETE FROM connect_class_code WHERE expires_at<=?", now),
    stmt(
      db,
      "DELETE FROM connect_pin_guard WHERE updated_at<? AND locked_until<=?",
      now - DAY,
      now,
    ),
    stmt(db, "DELETE FROM connect_audit WHERE at<?", now - 400 * DAY),
    stmt(db, "DELETE FROM connect_session WHERE expires_at<=?", now),
  ]);
  await run(
    db,
    "INSERT INTO connect_flag VALUES ('last_sweep',?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",
    String(now),
    now,
  );
  return { learners: stale.length, classes: closed.length };
}

export async function dailySweep(db, now) {
  const last = await get(db, "SELECT updated_at AS at FROM connect_flag WHERE name='last_sweep'");
  if (!last || now - last.at > DAY) await sweep(db, now);
}
