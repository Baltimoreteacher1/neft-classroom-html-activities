// Who may open what. Every learning route asks here, and the answer always comes from the database, never the browser.
import { all, get, id, isId, run, stmt } from "./core.js";

const OWNER_FRESH_MS = 2 * 60 * 60 * 1000;
export const FLAGS = {
  // Each can be turned off by the owner without a release. Real student data also needs CONNECT_REAL_STUDENTS.
  join_requests: true,
  student_sync: true,
  submissions: true,
};

export class Denied extends Error {
  constructor(code, status = 404) {
    super(code);
    this.code = code;
    this.status = status;
  }
}
export const deny = (code, status) => {
  throw new Denied(code, status);
};

export const audit = (ctx, action, target = "", orgId = null) =>
  stmt(
    ctx.db,
    "INSERT INTO connect_audit VALUES (?,?,?,?,?,?,?)",
    id(),
    ctx.now,
    ctx.session?.role ?? "none",
    ctx.session?.subjectId ?? "",
    action,
    target,
    orgId,
  );

export async function flag(ctx, name) {
  const row = await get(ctx.db, "SELECT value FROM connect_flag WHERE name=?", name);
  return row ? row.value === "1" : FLAGS[name];
}

/** The teacher's own access row, or null. A signed-in Google account alone opens no class. */
export const teacherAccess = ({ db, session }) =>
  session?.role === "teacher"
    ? get(
        db,
        `SELECT a.status,a.label,a.share_code AS shareCode,a.org_id AS orgId,o.name AS orgName,o.data_mode AS dataMode
         FROM connect_teacher_access a LEFT JOIN connect_org o ON o.id=a.org_id AND o.archived_at IS NULL
         WHERE a.adult_id=?`,
        session.subjectId,
      )
    : null;

/** Real names and real work need both the site switch and an organization the owner marked as authorized. */
export const realStudents = (ctx, dataMode) =>
  ctx.features.realStudents && dataMode === "authorized";

export async function requireTeacher(ctx) {
  if (ctx.session?.role !== "teacher") deny("unauthorized", 401);
  const access = await teacherAccess(ctx);
  if (access?.status !== "approved" || !access.orgName) deny("not-approved", 403);
  // An authorized organization is closed, not downgraded, while the site switch is off.
  if (access.dataMode === "authorized" && !ctx.features.realStudents)
    deny("real-students-off", 403);
  return access;
}

/** A class this teacher owns or co-teaches, inside their own organization. `owner: true` refuses co-teachers. */
export async function requireClass(ctx, classroomId, { owner = false, archived = false } = {}) {
  const access = await requireTeacher(ctx);
  const me = ctx.session.subjectId;
  const row = isId(classroomId)
    ? await get(
        ctx.db,
        `SELECT c.id,c.name,c.section,c.grade_band AS gradeBand,c.org_id AS orgId,c.archived_at AS archivedAt,
           c.teacher_id=? AS isOwner
         FROM connect_classroom c WHERE c.id=? AND c.kind='class' AND c.org_id=?
           AND (c.teacher_id=? OR EXISTS(SELECT 1 FROM connect_co_teacher t WHERE t.classroom_id=c.id AND t.teacher_id=?))`,
        me,
        classroomId,
        access.orgId,
        me,
        me,
      )
    : null;
  if (!row || (row.archivedAt && !archived) || (owner && !row.isOwner))
    deny("classroom-unavailable");
  return { ...row, isOwner: Boolean(row.isOwner), dataMode: access.dataMode };
}

export async function requireMember(ctx, classroomId, learnerId, options) {
  const classroom = await requireClass(ctx, classroomId, options);
  const learner = isId(learnerId)
    ? await get(
        ctx.db,
        `SELECT l.id,l.alias,l.home_classroom_id AS homeClassroomId,m.joined_at AS joinedAt
         FROM connect_membership m JOIN connect_learner l ON l.id=m.learner_id
         WHERE m.classroom_id=? AND m.learner_id=?`,
        classroomId,
        learnerId,
      )
    : null;
  if (!learner) deny("learner-unavailable");
  return { classroom, learner };
}

/**
 * The learner whose page this session may open. A student opens only their own. A guardian opens a child in their own
 * home group, or, to look only, a child a teacher linked to them (`linked`). `work: true` is for reading or changing
 * everything the child saved, which a linked guardian may not do: the link covers one class, not the whole account.
 */
export async function requireLearner(ctx, learnerId, { work = false } = {}) {
  const { db, session } = ctx;
  if (session?.role === "student") {
    if (learnerId && learnerId !== session.subjectId) deny("learner-unavailable");
    const row = await get(
      db,
      `SELECT l.id,l.alias,l.preferences FROM connect_learner l
       JOIN connect_credential c ON c.learner_id=l.id WHERE l.id=? AND c.status='active'`,
      session.subjectId,
    );
    return row ?? deny("unauthorized", 401);
  }
  if (session?.role !== "family") deny("unauthorized", 401);
  if (!isId(learnerId)) deny("learner-unavailable");
  const row = await get(
    db,
    `SELECT l.id,l.alias,l.preferences,
       EXISTS(SELECT 1 FROM connect_classroom h WHERE h.id=l.home_classroom_id AND h.kind='home'
         AND h.teacher_id=?2 AND h.archived_at IS NULL) AS own,
       EXISTS(SELECT 1 FROM connect_family_link f JOIN connect_classroom c ON c.id=f.classroom_id
         AND c.archived_at IS NULL WHERE f.learner_id=l.id AND f.family_id=?2) AS linked
     FROM connect_learner l JOIN connect_credential k ON k.learner_id=l.id AND k.status='active' WHERE l.id=?1`,
    learnerId,
    session.subjectId,
  );
  if (!row || !(row.own || (row.linked && !work))) deny("learner-unavailable");
  return { id: row.id, alias: row.alias, preferences: row.preferences, linked: !row.own };
}

/** Classes whose assignments this person may see for this learner. A linked guardian sees only the linking class. */
export function learnerClasses({ db, session }, learnerId) {
  const base = `SELECT c.id,c.name,c.section,c.grade_band AS gradeBand,c.kind,m.joined_at AS joinedAt
    FROM connect_membership m JOIN connect_classroom c ON c.id=m.classroom_id AND c.archived_at IS NULL
    WHERE m.learner_id=?`;
  if (session.role === "student") return all(db, `${base} ORDER BY c.name`, learnerId);
  return all(
    db,
    `${base} AND (EXISTS(SELECT 1 FROM connect_learner l JOIN connect_classroom h ON h.id=l.home_classroom_id
         WHERE l.id=m.learner_id AND h.kind='home' AND h.teacher_id=?)
       OR EXISTS(SELECT 1 FROM connect_family_link f WHERE f.classroom_id=c.id AND f.learner_id=m.learner_id AND f.family_id=?))
     ORDER BY c.name`,
    learnerId,
    session.subjectId,
    session.subjectId,
  );
}

/** The owner's workspace: an address on CONNECT_OWNER_EMAILS, proved by a Google sign-in in the last two hours. */
export async function requireOwner(ctx) {
  if (ctx.session?.role !== "teacher") deny("unauthorized", 401);
  const row = await get(
    ctx.db,
    "SELECT created_at AS createdAt FROM connect_owner_session WHERE session_id=?",
    ctx.session.sessionId,
  );
  if (!row) deny("unavailable");
  if (ctx.now - row.createdAt > OWNER_FRESH_MS) deny("sign-in-again", 403);
}

export const touch = (ctx, learnerId) =>
  run(
    ctx.db,
    "UPDATE connect_credential SET last_active_at=? WHERE learner_id=? AND (last_active_at IS NULL OR last_active_at<?)",
    ctx.now,
    learnerId,
    ctx.now - 600_000,
  );

export const cleanText = (value, max) => {
  if (typeof value !== "string") return "";
  // Keep line breaks; drop other control characters. Output is always escaped where it is shown.
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\P{C}\n]/gu, "")
    .trim()
    .slice(0, max);
};
export const cleanLine = (value, max) => cleanText(value, max).replace(/\s+/g, " ");
