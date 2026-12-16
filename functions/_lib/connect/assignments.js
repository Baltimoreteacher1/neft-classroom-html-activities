// Assignments, turned-in work, and teacher feedback.
import {
  audit,
  cleanLine,
  cleanText,
  flag,
  learnerClasses,
  requireClass,
  requireLearner,
  requireMember,
  touch,
} from "./access.js";
import { all, error, get, id, isId, limited, stmt } from "./core.js";
import { responsesFrom, workKeysFor } from "./evidence.js";
import { resolveActivity } from "./registry.js";

const SUPPORT = new Set(["", "more", "some", "independent"]);
export const RUBRIC = ["meaning", "details", "language", "conventions"];
const DAY = 86_400_000;
const MUTATION = /^[a-z0-9-]{16,64}$/;
const ok = (value = {}) => ({ ok: true, ...value });
const ASSIGNMENT = `a.id,a.activity_id AS activityId,a.title,a.href,a.domain,a.instructions,a.support,a.due_at AS dueAt,
  a.needs_submission AS needsSubmission,a.allow_resubmit AS allowResubmit,a.audience,a.created_at AS createdAt`;
const flags = (row) => ({
  ...row,
  needsSubmission: Boolean(row.needsSubmission),
  allowResubmit: Boolean(row.allowResubmit),
});

function readDue(value, now) {
  if (value === null || value === undefined) return null;
  return Number.isSafeInteger(value) && value > now - DAY && value < now + 366 * DAY
    ? value
    : undefined;
}

/** POST teach/assign {classroomIds, activityId, title?, learnerIds?, groupIds?, instructions, support, dueAt, ...} */
export async function assign(ctx) {
  const { db, body, now } = ctx;
  const activity = resolveActivity(body.activityId, body.title);
  const dueAt = readDue(body.dueAt, now);
  const support = body.support ?? "";
  if (!activity || dueAt === undefined || !SUPPORT.has(support)) return error("invalid-assignment");
  const classIds = Array.isArray(body.classroomIds)
    ? [...new Set(body.classroomIds)].slice(0, 12)
    : [];
  if (!classIds.length) return error("classroom-unavailable", 404);
  const picked = [body.learnerIds, body.groupIds].map((list) =>
    Array.isArray(list) ? list.filter(isId).slice(0, 80) : [],
  );
  const selected = picked[0].length + picked[1].length > 0;
  if (selected && classIds.length > 1) return error("invalid-assignment");
  const statements = [];
  const ids = [];
  for (const classroomId of classIds) {
    const room = await requireClass(ctx, classroomId);
    const assignmentId = id();
    ids.push(assignmentId);
    statements.push(
      stmt(
        db,
        `INSERT INTO connect_assignment(id,classroom_id,activity_id,title,due_at,created_at,href,domain,instructions,support,needs_submission,allow_resubmit,audience)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        assignmentId,
        room.id,
        activity.id,
        activity.title,
        dueAt,
        now,
        activity.href,
        activity.domain,
        cleanText(body.instructions, 600),
        support,
        body.needsSubmission === false ? 0 : 1,
        body.allowResubmit === false ? 0 : 1,
        selected ? "selected" : "class",
      ),
    );
    if (selected)
      // Joined through the class list, so an id from another class adds nobody.
      statements.push(
        stmt(
          db,
          `INSERT INTO connect_assignment_recipient SELECT ?1,m.learner_id FROM connect_membership m WHERE m.classroom_id=?2 AND (
             m.learner_id IN (SELECT value FROM json_each(?3)) OR m.learner_id IN (SELECT g.learner_id FROM connect_group_member g
               JOIN connect_group c ON c.id=g.group_id AND c.classroom_id=?2 WHERE g.group_id IN (SELECT value FROM json_each(?4))))`,
          assignmentId,
          room.id,
          JSON.stringify(picked[0]),
          JSON.stringify(picked[1]),
        ),
      );
    statements.push(audit(ctx, "assigned", assignmentId, room.orgId));
  }
  await db.batch(statements);
  return ok({ assignmentIds: ids });
}

const classAssignment = (ctx, room, assignmentId) =>
  isId(assignmentId)
    ? get(
        ctx.db,
        `SELECT ${ASSIGNMENT} FROM connect_assignment a WHERE a.id=? AND a.classroom_id=? AND a.archived_at IS NULL`,
        assignmentId,
        room.id,
      )
    : null;

export async function editAssignment(ctx) {
  const { db, body, now } = ctx;
  const room = await requireClass(ctx, body.classroomId);
  const row = await classAssignment(ctx, room, body.assignmentId);
  if (!row) return error("assignment-unavailable", 404);
  if (body.archive === true) {
    await db.batch([
      stmt(db, "UPDATE connect_assignment SET archived_at=? WHERE id=?", now, row.id),
      audit(ctx, "assignment-closed", row.id, room.orgId),
    ]);
    return ok();
  }
  const dueAt = readDue(body.dueAt, now);
  if (dueAt === undefined || !SUPPORT.has(body.support ?? "")) return error("invalid-assignment");
  await stmt(
    db,
    "UPDATE connect_assignment SET instructions=?,due_at=?,support=?,allow_resubmit=? WHERE id=?",
    cleanText(body.instructions, 600),
    dueAt,
    body.support ?? "",
    body.allowResubmit === false ? 0 : 1,
    row.id,
  ).run();
  return ok();
}

/** Everyone an assignment is for, with how far each got. `done`: turned in, or finished when nothing is turned in. */
const PROGRESS = `SELECT a.id AS assignmentId,l.id AS learnerId,l.alias,e.completed_at AS completedAt,e.correct,e.total,
    e.attempts,e.updated_at AS practicedAt,s.id AS submissionId,s.attempt,s.status,s.submitted_at AS submittedAt
  FROM connect_assignment a JOIN connect_membership m ON m.classroom_id=a.classroom_id JOIN connect_learner l ON l.id=m.learner_id
  LEFT JOIN connect_evidence e ON e.learner_id=l.id AND e.activity_id=a.activity_id AND e.updated_at>=m.joined_at
  LEFT JOIN connect_submission s ON s.assignment_id=a.id AND s.learner_id=l.id
    AND s.attempt=(SELECT MAX(x.attempt) FROM connect_submission x WHERE x.assignment_id=a.id AND x.learner_id=l.id)
  WHERE a.classroom_id=? AND a.archived_at IS NULL AND (a.audience='class'
    OR EXISTS(SELECT 1 FROM connect_assignment_recipient r WHERE r.assignment_id=a.id AND r.learner_id=l.id))`;

/** GET teach/assignments?id= */
export async function classAssignments(ctx) {
  const room = await requireClass(ctx, ctx.url.searchParams.get("id"));
  const [rows, people] = await Promise.all([
    all(
      ctx.db,
      `SELECT ${ASSIGNMENT} FROM connect_assignment a WHERE a.classroom_id=? AND a.archived_at IS NULL ORDER BY a.created_at DESC LIMIT 200`,
      room.id,
    ),
    all(ctx.db, `${PROGRESS} ORDER BY l.alias COLLATE NOCASE`, room.id),
  ]);
  return {
    assignments: rows.map((row) => ({
      ...flags(row),
      level: resolveActivity(row.activityId)?.level ?? "open",
      students: people
        .filter((p) => p.assignmentId === row.id)
        .map(({ assignmentId, ...rest }) => rest),
    })),
  };
}

/** GET teach/review?id=&all=1: the work waiting for this teacher, oldest first. */
export async function reviewQueue(ctx) {
  const room = await requireClass(ctx, ctx.url.searchParams.get("id"));
  const everything = ctx.url.searchParams.get("all") === "1";
  const rows = await all(
    ctx.db,
    `SELECT s.id,s.attempt,s.status,s.submitted_at AS submittedAt,l.id AS learnerId,l.alias,a.title,a.domain
     FROM connect_submission s JOIN connect_assignment a ON a.id=s.assignment_id JOIN connect_learner l ON l.id=s.learner_id
     JOIN connect_membership m ON m.learner_id=l.id AND m.classroom_id=a.classroom_id
     WHERE a.classroom_id=? ${everything ? "" : "AND s.status='submitted'"} ORDER BY s.submitted_at ${everything ? "DESC" : ""} LIMIT 200`,
    room.id,
  );
  return { submissions: rows };
}

const feedbackFor = (db, submissionIds) =>
  all(
    db,
    `SELECT submission_id AS submissionId,id,body,rubric,decision,created_at AS createdAt,seen_at AS seenAt
     FROM connect_feedback WHERE submission_id IN (SELECT value FROM json_each(?)) ORDER BY created_at`,
    JSON.stringify(submissionIds),
  );
async function versions(db, assignmentId, learnerId) {
  const rows = await all(
    db,
    `SELECT id,attempt,response,work,status,submitted_at AS submittedAt FROM connect_submission
     WHERE assignment_id=? AND learner_id=? ORDER BY attempt`,
    assignmentId,
    learnerId,
  );
  const notes = await feedbackFor(
    db,
    rows.map((row) => row.id),
  );
  return rows.map((row) => ({
    ...row,
    work: JSON.parse(row.work),
    feedback: notes
      .filter((n) => n.submissionId === row.id)
      .map((n) => ({ ...n, rubric: JSON.parse(n.rubric) })),
  }));
}

/** GET teach/submission?classroomId=&submissionId=: every version, so the first and the revision sit side by side. */
export async function submissionDetail(ctx) {
  const query = ctx.url.searchParams;
  const room = await requireClass(ctx, query.get("classroomId"));
  const row = await get(
    ctx.db,
    `SELECT s.assignment_id AS assignmentId,s.learner_id AS learnerId FROM connect_submission s
     JOIN connect_assignment a ON a.id=s.assignment_id WHERE s.id=? AND a.classroom_id=?`,
    query.get("submissionId") ?? "",
    room.id,
  );
  if (!row) return error("submission-unavailable", 404);
  const { learner } = await requireMember(ctx, room.id, row.learnerId);
  const assignment = await get(
    ctx.db,
    `SELECT ${ASSIGNMENT} FROM connect_assignment a WHERE a.id=?`,
    row.assignmentId,
  );
  await audit(ctx, "work-opened", learner.id, room.orgId).run();
  return {
    learner: { id: learner.id, alias: learner.alias },
    assignment: flags(assignment),
    versions: await versions(ctx.db, row.assignmentId, learner.id),
  };
}

/** POST teach/feedback {classroomId, submissionId, body, rubric, decision} */
export async function giveFeedback(ctx) {
  const { db, body, now } = ctx;
  const room = await requireClass(ctx, body.classroomId);
  const text = cleanText(body.body, 3000);
  const rubric = {};
  for (const part of RUBRIC)
    if ([1, 2, 3, 4].includes(body.rubric?.[part])) rubric[part] = body.rubric[part];
  if (!["revise", "reviewed"].includes(body.decision)) return error("invalid-feedback");
  if (!text && (body.decision === "revise" || !Object.keys(rubric).length))
    return error("feedback-empty");
  const row = await get(
    db,
    `SELECT s.id,s.learner_id AS learnerId,s.attempt,a.allow_resubmit AS again,
       (SELECT MAX(x.attempt) FROM connect_submission x WHERE x.assignment_id=s.assignment_id AND x.learner_id=s.learner_id) AS latest
     FROM connect_submission s JOIN connect_assignment a ON a.id=s.assignment_id
     JOIN connect_membership m ON m.classroom_id=a.classroom_id AND m.learner_id=s.learner_id
     WHERE s.id=? AND a.classroom_id=?`,
    body.submissionId ?? "",
    room.id,
  );
  if (!row) return error("submission-unavailable", 404);
  if (row.attempt !== row.latest) return error("newer-version", 409);
  if (body.decision === "revise" && !row.again) return error("no-revision", 409);
  await db.batch([
    stmt(
      db,
      "INSERT INTO connect_feedback(id,submission_id,teacher_id,body,rubric,decision,created_at) VALUES (?,?,?,?,?,?,?)",
      id(),
      row.id,
      ctx.session.subjectId,
      text,
      JSON.stringify(rubric),
      body.decision,
      now,
    ),
    stmt(db, "UPDATE connect_submission SET status=? WHERE id=?", body.decision, row.id),
    audit(ctx, `feedback-${body.decision}`, row.learnerId, room.orgId),
  ]);
  return ok();
}

/* ---------- the student's side ---------- */

const mine = (ctx, learner, classIds, where = "", ...args) =>
  all(
    ctx.db,
    `SELECT ${ASSIGNMENT},a.classroom_id AS classroomId,e.completed_at AS completedAt,e.correct,e.total,e.updated_at AS practicedAt,
       s.id AS submissionId,s.attempt,s.status,s.submitted_at AS submittedAt,
       (SELECT COUNT(*) FROM connect_feedback f JOIN connect_submission x ON x.id=f.submission_id
          WHERE x.assignment_id=a.id AND x.learner_id=?1 AND f.seen_at IS NULL) AS newFeedback
     FROM connect_assignment a LEFT JOIN connect_evidence e ON e.learner_id=?1 AND e.activity_id=a.activity_id
     LEFT JOIN connect_submission s ON s.assignment_id=a.id AND s.learner_id=?1
       AND s.attempt=(SELECT MAX(x.attempt) FROM connect_submission x WHERE x.assignment_id=a.id AND x.learner_id=?1)
     WHERE a.archived_at IS NULL AND a.classroom_id IN (SELECT value FROM json_each(?2)) AND (a.audience='class'
       OR EXISTS(SELECT 1 FROM connect_assignment_recipient r WHERE r.assignment_id=a.id AND r.learner_id=?1)) ${where}
     ORDER BY a.due_at IS NULL,a.due_at,a.created_at DESC LIMIT 100`,
    learner.id,
    JSON.stringify(classIds),
    ...args,
  );

/** GET learn/home?learnerId=: one call for the whole dashboard. */
export async function learnerHome(ctx) {
  const learner = await requireLearner(ctx, ctx.url.searchParams.get("learnerId"));
  const classes = await learnerClasses(ctx, learner.id);
  const since = learner.linked ? Math.min(...classes.map((c) => c.joinedAt), ctx.now) : 0;
  const [assignments, evidence, items] = await Promise.all([
    mine(
      ctx,
      learner,
      classes.map((c) => c.id),
    ),
    all(
      ctx.db,
      `SELECT activity_id AS activityId,domain,attempts,correct,total,completed_at AS completedAt,updated_at AS updatedAt
       FROM connect_evidence WHERE learner_id=? AND updated_at>=? ORDER BY updated_at DESC LIMIT 300`,
      learner.id,
      since,
    ),
    learner.linked
      ? []
      : all(
          ctx.db,
          "SELECT item_key AS key,updated_at AS updatedAt FROM connect_work WHERE learner_id=? AND value IS NOT NULL ORDER BY updated_at DESC LIMIT 60",
          learner.id,
        ),
  ]);
  return {
    learner: {
      linked: Boolean(learner.linked),
      id: learner.id,
      alias: learner.alias,
      preferences: JSON.parse(learner.preferences || "{}"),
    },
    classes: classes.map(({ joinedAt, ...rest }) => rest),
    assignments: assignments.map((row) => ({
      ...flags(row),
      ...titles(row.activityId, row.title),
    })),
    evidence: evidence.map((row) => ({ ...row, ...titles(row.activityId) })),
    work: items,
  };
}
function titles(activityId, title) {
  const found = resolveActivity(activityId, title);
  return {
    title: title ?? found?.title ?? "",
    titleEs: found?.titleEs ?? title ?? "",
    href: found?.href ?? "",
    level: found?.level ?? "open",
  };
}

async function ownAssignment(ctx, learner, assignmentId) {
  if (!isId(assignmentId)) return null;
  const classes = await learnerClasses(ctx, learner.id);
  const [row] = await mine(
    ctx,
    learner,
    classes.map((c) => c.id),
    "AND a.id=?3",
    assignmentId,
  );
  return row ?? null;
}

async function savedResponses(db, learnerId, activityId) {
  const { exact, prefixes = [] } = workKeysFor(activityId);
  const rows = await all(
    db,
    `SELECT item_key AS key,value FROM connect_work WHERE learner_id=?1 AND value IS NOT NULL AND (item_key IN (SELECT value FROM json_each(?2))
       OR EXISTS(SELECT 1 FROM json_each(?3) p WHERE substr(item_key,1,length(p.value))=p.value)) ORDER BY item_key`,
    learnerId,
    JSON.stringify(exact),
    JSON.stringify(prefixes),
  );
  return responsesFrom(activityId, rows);
}

/** GET learn/assignment?assignmentId=&learnerId=: what will be sent, and everything sent before with its feedback. */
export async function assignmentDetail(ctx) {
  const query = ctx.url.searchParams;
  const learner = await requireLearner(ctx, query.get("learnerId"));
  const row = await ownAssignment(ctx, learner, query.get("assignmentId"));
  if (!row) return error("assignment-unavailable", 404);
  const [list, work] = await Promise.all([
    versions(ctx.db, row.id, learner.id),
    learner.linked ? [] : savedResponses(ctx.db, learner.id, row.activityId),
  ]);
  return {
    assignment: { ...flags(row), ...titles(row.activityId, row.title) },
    work,
    versions: list,
  };
}

/** POST learn/submit {assignmentId, response, mutationId}. The server reads the saved work itself. */
export async function submit(ctx) {
  const { db, body, now } = ctx;
  // A guardian can open and practice, but only the student turns work in.
  if (ctx.session?.role !== "student") return error("student-only", 403);
  const learner = await requireLearner(ctx);
  if (!(await flag(ctx, "submissions"))) return error("submissions-off", 503);
  if (await limited(ctx, `submit-${learner.id}`, 40)) return error("try-later", 429);
  if (!MUTATION.test(body.mutationId ?? "")) return error("invalid-mutation");
  const row = await ownAssignment(ctx, learner, body.assignmentId);
  if (!row) return error("assignment-unavailable", 404);
  const before = await get(
    db,
    "SELECT attempt FROM connect_submission WHERE learner_id=? AND mutation_id=?",
    learner.id,
    body.mutationId,
  );
  if (before) return ok({ attempt: before.attempt });
  if (row.attempt && !row.allowResubmit) return error("already-submitted", 409);
  if (row.attempt >= 20) return error("already-submitted", 409);
  const response = cleanText(body.response, 8000);
  const work = await savedResponses(db, learner.id, row.activityId);
  if (!response && !work.length && !row.completedAt) return error("nothing-to-submit");
  const result = row.total ? { correct: row.correct, total: row.total } : null;
  const attempt = (row.attempt ?? 0) + 1;
  const { meta } = await stmt(
    db,
    // Two clicks in two tabs: the second finds the attempt number taken and adds nothing.
    "INSERT OR IGNORE INTO connect_submission(id,assignment_id,learner_id,attempt,response,work,mutation_id,submitted_at) VALUES (?,?,?,?,?,?,?,?)",
    id(),
    row.id,
    learner.id,
    attempt,
    response,
    JSON.stringify({ items: work, result }),
    body.mutationId,
    now,
  ).run();
  await touch(ctx, learner.id);
  return meta.changes ? ok({ attempt }) : error("already-submitted", 409);
}

export async function feedbackSeen(ctx) {
  if (ctx.session?.role !== "student") return error("student-only", 403);
  await stmt(
    ctx.db,
    `UPDATE connect_feedback SET seen_at=? WHERE seen_at IS NULL AND submission_id IN
       (SELECT id FROM connect_submission WHERE learner_id=? AND assignment_id=?)`,
    ctx.now,
    ctx.session.subjectId,
    ctx.body.assignmentId ?? "",
  ).run();
  return ok();
}

const PREFS = {
  lang: ["en", "es", "bi"],
  band: ["K-2", "3-5", "6-8"],
  sound: ["on", "off"],
  text: ["normal", "large"],
};
export async function savePreferences(ctx) {
  const learner = await requireLearner(ctx, ctx.body.learnerId, { work: true });
  const current = JSON.parse(learner.preferences || "{}");
  for (const [name, allowed] of Object.entries(PREFS))
    if (allowed.includes(ctx.body.preferences?.[name])) current[name] = ctx.body.preferences[name];
  await stmt(
    ctx.db,
    "UPDATE connect_learner SET preferences=? WHERE id=?",
    JSON.stringify(current),
    learner.id,
  ).run();
  return ok({ preferences: current });
}

/* ---------- reports ---------- */

/** GET teach/report?id=: counts of recorded work only. No level, no prediction. */
export async function classReport(ctx) {
  const room = await requireClass(ctx, ctx.url.searchParams.get("id"));
  const [evidence, progress] = await Promise.all([
    all(
      ctx.db,
      `SELECT e.learner_id AS learnerId,e.domain,COUNT(*) AS started,SUM(e.completed_at IS NOT NULL) AS finished,SUM(e.attempts) AS attempts,
         SUM(CASE WHEN e.total IS NOT NULL THEN e.correct END) AS correct,SUM(e.total) AS total,MAX(e.updated_at) AS lastAt
       FROM connect_evidence e JOIN connect_membership m ON m.learner_id=e.learner_id AND m.classroom_id=?
       WHERE e.updated_at>=m.joined_at GROUP BY e.learner_id,e.domain`,
      room.id,
    ),
    all(ctx.db, PROGRESS, room.id),
  ]);
  const weeks = await all(
    ctx.db,
    `SELECT CAST((?1-e.updated_at)/604800000 AS INTEGER) AS weeksAgo,COUNT(*) AS activities,COUNT(DISTINCT e.learner_id) AS students
     FROM connect_evidence e JOIN connect_membership m ON m.learner_id=e.learner_id AND m.classroom_id=?2
     WHERE e.updated_at>=m.joined_at AND e.updated_at>?1-604800000*8 GROUP BY weeksAgo ORDER BY weeksAgo`,
    ctx.now,
    room.id,
  );
  return { evidence, assignments: progress.map(({ alias, ...rest }) => rest), weeks };
}

/** GET teach/student?classroomId=&learnerId= */
export async function studentProfile(ctx) {
  const query = ctx.url.searchParams;
  const { classroom: room, learner } = await requireMember(
    ctx,
    query.get("classroomId"),
    query.get("learnerId"),
  );
  const [evidence, progress, history] = await Promise.all([
    all(
      ctx.db,
      `SELECT activity_id AS activityId,domain,attempts,correct,total,completed_at AS completedAt,updated_at AS updatedAt
       FROM connect_evidence WHERE learner_id=? AND updated_at>=? ORDER BY updated_at DESC LIMIT 200`,
      learner.id,
      learner.joinedAt,
    ),
    all(ctx.db, `${PROGRESS} AND l.id=?`, room.id, learner.id),
    all(
      ctx.db,
      `SELECT s.id,s.attempt,s.status,s.submitted_at AS submittedAt,a.title FROM connect_submission s JOIN connect_assignment a ON a.id=s.assignment_id
       WHERE s.learner_id=? AND a.classroom_id=? ORDER BY s.submitted_at DESC LIMIT 100`,
      learner.id,
      room.id,
    ),
  ]);
  await audit(ctx, "profile-opened", learner.id, room.orgId).run();
  return {
    learner: { id: learner.id, alias: learner.alias },
    evidence: evidence.map((row) => ({ ...row, ...titles(row.activityId) })),
    assignments: progress,
    submissions: history,
  };
}
