import { validateAlias } from "../../../shared/class-platform/contract.js";
import {
  all,
  CODE_AGE,
  error,
  get,
  hash,
  id,
  isId,
  json,
  limited,
  privateHash,
  randomToken,
  run,
  sessionInsert,
  stmt,
} from "./core.js";

const GRADES = new Set(["K-2", "3-5", "6-8", "9-12", "adult"]);
const readCode = (body) => (typeof body?.code === "string" ? body.code.trim() : "");
const KIND_PREFIX = { student: "S", classroom: "C", family: "F" };
const CLASS = "c.id,c.name,c.grade_band AS gradeBand";
const READ_CLASS = `SELECT ${CLASS} FROM connect_classroom c`;
export const ACTIVITY = {
  id: "grades-6-8-mission-community-garden",
  href: "/practice/grades-6-8/missions/community-garden/",
  title: "Community Garden Language Mission",
};

const normalizeText = (text, max) =>
  typeof text === "string" && text.length <= max && !/[\p{C}<>]/u.test(text) ? text.trim() : "";

function credential(kind) {
  return `${KIND_PREFIX[kind]}-${randomToken(kind === "classroom" ? 12 : 24)}`;
}

function codeMatches(code, kind) {
  return (
    typeof code === "string" &&
    code.startsWith(`${KIND_PREFIX[kind]}-`) &&
    (kind === "classroom" ? /^[A-Za-z0-9_-]{16}$/ : /^[A-Za-z0-9_-]{32}$/).test(code.slice(2))
  );
}

async function issue(
  ctx,
  kind,
  classroomId,
  learnerId = null,
  emailHash = null,
  limit = 1,
  prior = [],
) {
  const { db, now } = ctx;
  const code = credential(kind);
  const expiresAt = now + CODE_AGE;
  await db.batch([
    ...prior,
    stmt(
      db,
      `INSERT INTO connect_invite(code_hash,kind,classroom_id,learner_id,email_hash,remaining,expires_at)
       VALUES (?,?,?,?,?,?,?)`,
      await hash(code),
      kind,
      classroomId,
      learnerId,
      emailHash,
      limit,
      expiresAt,
    ),
  ]);
  return { code, expiresAt };
}

const revokeOld = (ctx, kind, classId, learnerId, emailHash = null) =>
  stmt(
    ctx.db,
    `UPDATE connect_invite SET revoked_at=?
     WHERE kind=? AND classroom_id=? AND learner_id IS ? AND email_hash IS ? AND revoked_at IS NULL`,
    ctx.now,
    kind,
    classId,
    learnerId,
    emailHash,
  );

export async function teacherClass({ db, session }, classroomId) {
  if (session?.role !== "teacher" || !isId(classroomId)) return null;
  return get(
    db,
    `${READ_CLASS} WHERE c.id=? AND c.teacher_id=? AND c.archived_at IS NULL`,
    classroomId,
    session.subjectId,
  );
}

export async function learnerAccess({ db, session }, classroomId, learnerId) {
  if (!isId(classroomId) || !isId(learnerId)) return null;
  if (session?.role === "student" && session.subjectId === learnerId) {
    return get(
      db,
      `SELECT m.learner_id FROM connect_membership m
      JOIN connect_classroom c ON c.id=m.classroom_id AND c.archived_at IS NULL
      WHERE m.classroom_id=? AND m.learner_id=?`,
      classroomId,
      learnerId,
    );
  }
  if (session?.role === "family") {
    return get(
      db,
      `SELECT f.learner_id FROM connect_family_link f
      JOIN connect_classroom c ON c.id=f.classroom_id AND c.archived_at IS NULL
      WHERE f.classroom_id=? AND f.learner_id=? AND f.family_id=?`,
      classroomId,
      learnerId,
      session.subjectId,
    );
  }
  return null;
}

export async function me({ db, session }) {
  if (!session) return { role: null, classrooms: [], children: [] };
  const { role, subjectId } = session;
  if (role === "teacher") {
    const classrooms = await all(
      db,
      `${READ_CLASS} WHERE c.teacher_id=? AND c.archived_at IS NULL ORDER BY c.name`,
      subjectId,
    );
    return { role, subjectId, classrooms, children: [] };
  }
  if (role === "student") {
    const classrooms = await all(
      db,
      `${READ_CLASS} JOIN connect_membership m ON m.classroom_id=c.id
       WHERE m.learner_id=? AND c.archived_at IS NULL ORDER BY c.name`,
      subjectId,
    );
    const learner = await get(
      db,
      "SELECT id,alias,preferences FROM connect_learner WHERE id=?",
      subjectId,
    );
    return {
      role,
      subjectId,
      classrooms,
      children: [],
      learner: { ...learner, preferences: JSON.parse(learner.preferences) },
    };
  }
  const rows = await all(
    db,
    `SELECT l.id,l.alias,c.id AS classroomId,c.name,c.grade_band AS gradeBand
     FROM connect_family_link f JOIN connect_learner l ON l.id=f.learner_id
     JOIN connect_classroom c ON c.id=f.classroom_id AND c.archived_at IS NULL
     WHERE f.family_id=? ORDER BY l.alias,c.name`,
    subjectId,
  );
  const children = new Map();
  for (const row of rows) {
    if (!children.has(row.id))
      children.set(row.id, { id: row.id, alias: row.alias, classrooms: [] });
    children
      .get(row.id)
      .classrooms.push({ id: row.classroomId, name: row.name, gradeBand: row.gradeBand });
  }
  return { role, subjectId, classrooms: [], children: [...children.values()] };
}

export async function studentSignin(ctx) {
  const { db, body, now, session } = ctx;
  if (await limited(ctx, "student-code", 60)) return error("try-later", 429);
  const code = readCode(body);
  if (!codeMatches(code, "student")) return error("invalid-code", 401);
  const codeHash = await hash(code);
  const invite = await get(
    db,
    `SELECT i.learner_id FROM connect_invite i JOIN connect_classroom c ON c.id=i.classroom_id
     WHERE i.code_hash=? AND i.kind='student' AND i.revoked_at IS NULL
     AND i.expires_at>? AND i.remaining=1 AND c.archived_at IS NULL`,
    codeHash,
    now,
  );
  if (!invite) return error("invalid-code", 401);
  const next = await sessionInsert(db, "student", invite.learner_id, now);
  const claim = id();
  const operations = [
    stmt(
      db,
      `UPDATE connect_invite SET remaining=0,last_claim=? WHERE code_hash=? AND revoked_at IS NULL
       AND expires_at>? AND remaining=1
       AND EXISTS(SELECT 1 FROM connect_classroom c WHERE c.id=classroom_id AND c.archived_at IS NULL)`,
      claim,
      codeHash,
      now,
    ),
    stmt(
      db,
      `INSERT INTO connect_session
       SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM connect_invite WHERE code_hash=? AND last_claim=?)`,
      next.sessionId,
      "student",
      invite.learner_id,
      next.expiresAt,
      codeHash,
      claim,
    ),
  ];
  if (session)
    operations.push(
      stmt(
        db,
        `DELETE FROM connect_session WHERE id=?
     AND EXISTS(SELECT 1 FROM connect_invite WHERE code_hash=? AND last_claim=?)`,
        session.sessionId,
        codeHash,
        claim,
      ),
    );
  const [result] = await db.batch(operations);
  return result.meta.changes
    ? json({ ok: true, role: "student" }, 200, { "Set-Cookie": next.cookie })
    : error("invalid-code", 401);
}

async function redeem(ctx, kind) {
  const { db, body, now, session } = ctx;
  if (session?.role !== (kind === "family" ? "family" : "student"))
    return error("unauthorized", 401);
  if (await limited(ctx, `redeem-${kind}`, 60)) return error("try-later", 429);
  const code = readCode(body);
  if (!codeMatches(code, kind)) return error("invalid-code", 401);
  const codeHash = await hash(code);
  const claim = id();
  const sub = session.subjectId;
  const allowed =
    kind === "family"
      ? `email_hash=(SELECT email_hash FROM connect_adult WHERE id=? AND role='family')`
      : `NOT EXISTS(SELECT 1 FROM connect_membership m WHERE m.classroom_id=connect_invite.classroom_id AND m.learner_id=?)`;
  const target =
    kind === "family"
      ? "connect_family_link(classroom_id,family_id,learner_id) SELECT classroom_id,?,learner_id"
      : "connect_membership(classroom_id,learner_id) SELECT classroom_id,?";
  const [changed] = await db.batch([
    stmt(
      db,
      `UPDATE connect_invite SET remaining=remaining-1,last_claim=?
      WHERE code_hash=? AND kind=? AND expires_at>? AND remaining>0 AND revoked_at IS NULL
      AND EXISTS(SELECT 1 FROM connect_classroom c WHERE c.id=classroom_id AND c.archived_at IS NULL)
      AND ${allowed}`,
      claim,
      codeHash,
      kind,
      now,
      sub,
    ),
    stmt(
      db,
      `INSERT OR IGNORE INTO ${target} FROM connect_invite WHERE code_hash=? AND last_claim=?`,
      sub,
      codeHash,
      claim,
    ),
  ]);
  return changed.meta.changes ? { ok: true } : error("invalid-code", 401);
}

async function listAssignments(db, classroomId) {
  const rows = await all(
    db,
    `SELECT id,classroom_id AS classroomId,activity_id AS activityId,title,due_at AS dueAt
     FROM connect_assignment WHERE classroom_id=? AND archived_at IS NULL ORDER BY created_at DESC`,
    classroomId,
  );
  return rows.map((row) => ({ ...row, href: ACTIVITY.href }));
}

async function roster(db, classroomId) {
  const learners = await all(
    db,
    `SELECT l.id,l.alias,l.home_classroom_id=m.classroom_id AS canRecover FROM connect_membership m JOIN connect_learner l ON l.id=m.learner_id
    WHERE m.classroom_id=? ORDER BY l.alias`,
    classroomId,
  );
  const links = await all(
    db,
    "SELECT family_id,learner_id FROM connect_family_link WHERE classroom_id=?",
    classroomId,
  );
  return learners.map((learner) => ({
    ...learner,
    canRecover: Boolean(learner.canRecover),
    canIssueDevice: Boolean(learner.canRecover),
    families: links
      .filter((row) => row.learner_id === learner.id)
      .map((row, index) => ({ id: row.family_id, label: String(index + 1) })),
  }));
}

async function manageTeacher(ctx, path) {
  const { db, body, session, now, request, url, features } = ctx;
  if (session?.role !== "teacher") return error("unauthorized", 401);
  if (path === "classrooms" && request.method === "POST") {
    const name = normalizeText(body?.name, 64);
    if (!name || !GRADES.has(body?.gradeBand)) return error("invalid-classroom");
    const classroom = { id: id(), name, gradeBand: body.gradeBand };
    await run(
      db,
      "INSERT INTO connect_classroom(id,teacher_id,name,grade_band,created_at,archived_at) VALUES (?,?,?,?,?,NULL)",
      classroom.id,
      session.subjectId,
      name,
      body.gradeBand,
      now,
    );
    return { ok: true, classroom };
  }
  const classroom = await teacherClass(
    ctx,
    request.method === "GET" ? url.searchParams.get("id") : body?.classroomId,
  );
  if (!classroom) return error("classroom-unavailable", 404);
  const classroomId = classroom.id;
  if (path === "classroom" && request.method === "GET")
    return {
      classroom,
      learners: await roster(db, classroomId),
      assignments: features.assignments ? await listAssignments(db, classroomId) : [],
    };
  if (request.method !== "POST") return error("method", 405);
  if (path === "archive") {
    await run(
      db,
      "UPDATE connect_classroom SET archived_at=? WHERE id=? AND teacher_id=?",
      now,
      classroomId,
      session.subjectId,
    );
    return { ok: true };
  }
  if (path === "learners" && features.student) {
    const alias = validateAlias(body?.alias);
    if (!alias.ok || alias.alias.includes(" ")) return error("invalid-alias");
    const learner = { id: id(), alias: alias.alias };
    const invitation = await issue(ctx, "student", classroomId, learner.id, null, 1, [
      stmt(
        db,
        "INSERT INTO connect_learner(id,alias,home_classroom_id,created_at) VALUES (?,?,?,?)",
        learner.id,
        learner.alias,
        classroomId,
        now,
      ),
      stmt(
        db,
        "INSERT INTO connect_membership(classroom_id,learner_id) VALUES (?,?)",
        classroomId,
        learner.id,
      ),
    ]);
    return { ok: true, learner, ...invitation };
  }
  if (path === "classroom-invitations" && features.student) {
    const limit = body?.limit;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return error("invalid-limit");
    return {
      ok: true,
      ...(await issue(ctx, "classroom", classroomId, null, null, limit, [
        revokeOld(ctx, "classroom", classroomId, null),
      ])),
    };
  }
  if (path === "classroom-invitations/revoke" && features.student) {
    await revokeOld(ctx, "classroom", classroomId, null).run();
    return { ok: true };
  }
  if (path === "assignments" && features.assignments) {
    const { activityId, dueAt = null } = body;
    if (
      activityId !== ACTIVITY.id ||
      (dueAt !== null &&
        (!Number.isSafeInteger(dueAt) || dueAt < now - 86400000 || dueAt > now + 366 * 86400000))
    ) {
      return error("invalid-assignment");
    }
    const assignment = {
      id: id(),
      classroomId,
      activityId,
      title: ACTIVITY.title,
      dueAt,
      href: ACTIVITY.href,
    };
    await run(
      db,
      "INSERT INTO connect_assignment(id,classroom_id,activity_id,title,due_at,created_at,archived_at) VALUES (?,?,?,?,?,?,NULL)",
      assignment.id,
      classroomId,
      activityId,
      assignment.title,
      dueAt,
      now,
    );
    return { ok: true, assignment };
  }
  if (path === "assignments/archive" && features.assignments) {
    const result = await run(
      db,
      "UPDATE connect_assignment SET archived_at=? WHERE id=? AND classroom_id=? AND archived_at IS NULL",
      now,
      body?.assignmentId ?? "",
      classroomId,
    );
    return result.meta.changes ? { ok: true } : error("assignment-unavailable", 404);
  }
  const learnerId = body?.learnerId;
  if (
    !isId(learnerId) ||
    !(await get(
      db,
      "SELECT 1 FROM connect_membership WHERE classroom_id=? AND learner_id=?",
      classroomId,
      learnerId,
    ))
  ) {
    return error("learner-unavailable", 404);
  }
  if (["student-invitations", "student-device-invitations"].includes(path) && features.student) {
    // Recovery is available to the issuing teacher. Additional classrooms can enroll an existing learner.
    const owner = await get(
      db,
      "SELECT 1 FROM connect_learner WHERE home_classroom_id=? AND id=?",
      classroomId,
      learnerId,
    );
    if (!owner) return error("recovery-unavailable", 403);
    const prior =
      path === "student-invitations"
        ? [
            revokeOld(ctx, "student", classroomId, learnerId),
            stmt(
              db,
              "DELETE FROM connect_session WHERE role='student' AND subject_id=?",
              learnerId,
            ),
          ]
        : [];
    return { ok: true, ...(await issue(ctx, "student", classroomId, learnerId, null, 1, prior)) };
  }
  if (path === "family-invitations" && features.family) {
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return error("invalid-email");
    const emailHash = await privateHash(ctx.env, "connect-email", email);
    return {
      ok: true,
      ...(await issue(ctx, "family", classroomId, learnerId, emailHash, 1, [
        revokeOld(ctx, "family", classroomId, learnerId, emailHash),
      ])),
    };
  }
  if (path === "family/revoke" && features.family && isId(body?.familyId)) {
    await db.batch([
      stmt(
        db,
        `UPDATE connect_invite SET revoked_at=? WHERE classroom_id=? AND learner_id=? AND kind='family'
        AND email_hash=(SELECT email_hash FROM connect_adult WHERE id=?) AND revoked_at IS NULL`,
        now,
        classroomId,
        learnerId,
        body.familyId,
      ),
      stmt(
        db,
        "DELETE FROM connect_family_link WHERE classroom_id=? AND learner_id=? AND family_id=?",
        classroomId,
        learnerId,
        body.familyId,
      ),
    ]);
    return { ok: true };
  }
  return error("unavailable", 404);
}

export async function handleClassroom(ctx, path) {
  const { request, url, session, features } = ctx;
  if (path === "enroll" && request.method === "POST" && features.student)
    return redeem(ctx, "classroom");
  if (path === "family/redeem" && request.method === "POST" && features.family)
    return redeem(ctx, "family");
  if (path === "assignments" && request.method === "GET" && features.assignments) {
    const classroomId = url.searchParams.get("classroomId");
    const learnerId =
      session?.role === "student" ? session.subjectId : url.searchParams.get("learnerId");
    if (
      !(await learnerAccess(ctx, classroomId, learnerId)) &&
      !(await teacherClass(ctx, classroomId))
    ) {
      return error("classroom-unavailable", 404);
    }
    return { assignments: await listAssignments(ctx.db, classroomId) };
  }
  return manageTeacher(ctx, path);
}
