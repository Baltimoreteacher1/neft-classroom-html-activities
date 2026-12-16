// A teacher's classes, students, groups and co-teachers.
import {
  audit,
  cleanLine,
  deny,
  realStudents,
  requireClass,
  requireMember,
  requireTeacher,
  teacherAccess,
} from "./access.js";
import { all, error, get, id, isId, stmt } from "./core.js";
import {
  endSessions,
  guardKey,
  insertCredential,
  issueClassCode,
  newCredential,
  newShareCode,
  validAlias,
} from "./credentials.js";
import { deleteClassroom, deleteLearners, exportLearner } from "./purge.js";

const GRADES = new Set(["K-2", "3-5", "6-8", "9-12", "adult"]);
export const MAX_CLASS = 60;
const MAX_CLASSES = 40;
const ANIMALS = [
  "Panda",
  "Otter",
  "Heron",
  "Robin",
  "Koala",
  "Lynx",
  "Finch",
  "Bison",
  "Gecko",
  "Moose",
  "Tapir",
  "Egret",
  "Okapi",
  "Quail",
  "Seal",
  "Ibis",
  "Lemur",
  "Wren",
  "Yak",
  "Crane",
];
const COLORS = ["Blue", "Green", "Gold", "Silver", "Red", "Amber", "Teal", "Coral"];
/** Names for a made-up class. Clearly not people, so nobody mistakes the class for a real one. */
export const madeUpName = (n) =>
  `${COLORS[n % COLORS.length]} ${ANIMALS[n % ANIMALS.length]}${n >= 40 ? ` ${Math.floor(n / 40) + 1}` : ""}`;

const ok = (value = {}) => ({ ok: true, ...value });

/** POST teach/request {label}: a signed-in teacher asks the site owner to open classes for them. */
export async function requestAccess(ctx) {
  if (ctx.session?.role !== "teacher") return error("unauthorized", 401);
  const label = cleanLine(ctx.body.label, 60);
  if (label.length < 3) return error("invalid-label");
  await ctx.db.batch([
    stmt(
      ctx.db,
      `INSERT INTO connect_teacher_access(adult_id,status,label,share_code,updated_at) VALUES (?,'requested',?,?,?)
       ON CONFLICT(adult_id) DO UPDATE SET label=excluded.label,updated_at=excluded.updated_at WHERE status='requested'`,
      ctx.session.subjectId,
      label,
      newShareCode(),
      ctx.now,
    ),
    audit(ctx, "teacher-requested", ctx.session.subjectId),
  ]);
  return ok();
}

export async function teacherHome(ctx) {
  if (ctx.session?.role !== "teacher") return error("unauthorized", 401);
  const access = await teacherAccess(ctx);
  const open = access?.status === "approved" && access.orgName;
  const closed = open && access.dataMode === "authorized" && !ctx.features.realStudents;
  if (!open || closed)
    return {
      access: {
        status: closed ? "paused" : (access?.status ?? "none"),
        label: access?.label ?? "",
      },
      classes: [],
    };
  const me = ctx.session.subjectId;
  const classes = await all(
    ctx.db,
    `SELECT c.id,c.name,c.section,c.grade_band AS gradeBand,c.archived_at AS archivedAt,c.teacher_id=?1 AS isOwner,
       (SELECT COUNT(*) FROM connect_membership m WHERE m.classroom_id=c.id) AS students,
       (SELECT COUNT(*) FROM connect_join_request j WHERE j.classroom_id=c.id AND j.expires_at>?3) AS requests,
       (SELECT COUNT(*) FROM connect_submission s JOIN connect_assignment a ON a.id=s.assignment_id
          WHERE a.classroom_id=c.id AND s.status='submitted') AS toReview
     FROM connect_classroom c WHERE c.kind='class' AND c.org_id=?2
       AND (c.teacher_id=?1 OR EXISTS(SELECT 1 FROM connect_co_teacher t WHERE t.classroom_id=c.id AND t.teacher_id=?1))
     ORDER BY c.archived_at IS NOT NULL,c.name,c.section`,
    me,
    access.orgId,
    ctx.now,
  );
  return {
    access: {
      status: "approved",
      label: access.label,
      org: access.orgName,
      madeUp: !realStudents(ctx, access.dataMode),
      shareCode: access.shareCode,
    },
    classes: classes.map((row) => ({ ...row, isOwner: Boolean(row.isOwner) })),
  };
}

export async function createClass(ctx) {
  const access = await requireTeacher(ctx);
  const name = cleanLine(ctx.body.name, 64);
  const section = cleanLine(ctx.body.section, 20);
  if (!name || !GRADES.has(ctx.body.gradeBand)) return error("invalid-classroom");
  const { n } = await get(
    ctx.db,
    "SELECT COUNT(*) AS n FROM connect_classroom WHERE teacher_id=? AND archived_at IS NULL",
    ctx.session.subjectId,
  );
  if (n >= MAX_CLASSES) return error("too-many-classes", 409);
  const classroomId = id();
  await ctx.db.batch([
    stmt(
      ctx.db,
      "INSERT INTO connect_classroom(id,teacher_id,name,grade_band,created_at,kind,org_id,section) VALUES (?,?,?,?,?,'class',?,?)",
      classroomId,
      ctx.session.subjectId,
      name,
      ctx.body.gradeBand,
      ctx.now,
      access.orgId,
      section,
    ),
    audit(ctx, "class-created", classroomId, access.orgId),
  ]);
  return ok({ classroom: { id: classroomId, name, section, gradeBand: ctx.body.gradeBand } });
}

export async function updateClass(ctx) {
  const { body, db } = ctx;
  const room = await requireClass(ctx, body.classroomId, { owner: true, archived: true });
  if (body.remove === true) {
    if (cleanLine(body.confirm, 64) !== room.name) return error("confirm-needed");
    await deleteClassroom(db, room.id);
    await audit(ctx, "class-deleted", room.id, room.orgId).run();
    return ok();
  }
  if (typeof body.archived === "boolean") {
    await db.batch([
      stmt(
        db,
        "UPDATE connect_classroom SET archived_at=? WHERE id=?",
        body.archived ? ctx.now : null,
        room.id,
      ),
      stmt(db, "DELETE FROM connect_class_code WHERE classroom_id=?", room.id),
      audit(ctx, body.archived ? "class-archived" : "class-restored", room.id, room.orgId),
    ]);
    return ok();
  }
  const name = cleanLine(body.name, 64);
  if (!name || !GRADES.has(body.gradeBand)) return error("invalid-classroom");
  await db.batch([
    stmt(
      db,
      "UPDATE connect_classroom SET name=?,section=?,grade_band=? WHERE id=?",
      name,
      cleanLine(body.section, 20),
      body.gradeBand,
      room.id,
    ),
    audit(ctx, "class-renamed", room.id, room.orgId),
  ]);
  return ok();
}

/** GET teach/class?id=: the roster with what each row of the table needs, in three queries whatever the class size. */
export async function classDetail(ctx) {
  const { db, now } = ctx;
  const room = await requireClass(ctx, ctx.url.searchParams.get("id"));
  const [students, groups, members, requests, code, team] = await Promise.all([
    all(
      db,
      `SELECT l.id,l.alias,CASE WHEN l.home_classroom_id=?1 THEN c.login_id END AS loginId,c.status,c.must_change AS mustChange,c.last_active_at AS lastActiveAt,
         l.home_classroom_id=?1 AS canReset,
         (SELECT COUNT(*) FROM connect_evidence e WHERE e.learner_id=l.id AND e.completed_at IS NOT NULL AND e.updated_at>=m.joined_at) AS finished,
         (SELECT COUNT(*) FROM connect_assignment a WHERE a.classroom_id=?1 AND a.archived_at IS NULL AND (a.audience='class'
            OR EXISTS(SELECT 1 FROM connect_assignment_recipient r WHERE r.assignment_id=a.id AND r.learner_id=l.id))) AS assigned,
         (SELECT COUNT(DISTINCT s.assignment_id) FROM connect_submission s JOIN connect_assignment a ON a.id=s.assignment_id
            WHERE a.classroom_id=?1 AND a.archived_at IS NULL AND s.learner_id=l.id) AS turnedIn
       FROM connect_membership m JOIN connect_learner l ON l.id=m.learner_id
       LEFT JOIN connect_credential c ON c.learner_id=l.id WHERE m.classroom_id=?1 ORDER BY l.alias COLLATE NOCASE`,
      room.id,
    ),
    all(db, "SELECT id,name FROM connect_group WHERE classroom_id=? ORDER BY name", room.id),
    all(
      db,
      "SELECT g.group_id AS groupId,g.learner_id AS learnerId FROM connect_group_member g JOIN connect_group c ON c.id=g.group_id WHERE c.classroom_id=?",
      room.id,
    ),
    all(
      db,
      `SELECT j.id,COALESCE(l.alias,j.alias) AS alias,j.learner_id IS NOT NULL AS hasAccount,j.created_at AS createdAt
       FROM connect_join_request j LEFT JOIN connect_learner l ON l.id=j.learner_id
       WHERE j.classroom_id=? AND j.expires_at>? ORDER BY j.created_at`,
      room.id,
      now,
    ),
    get(
      db,
      "SELECT remaining,expires_at AS expiresAt FROM connect_class_code WHERE classroom_id=? AND remaining>0 AND expires_at>?",
      room.id,
      now,
    ),
    all(
      db,
      `SELECT t.teacher_id AS id,a.label FROM connect_co_teacher t JOIN connect_teacher_access a ON a.adult_id=t.teacher_id
       WHERE t.classroom_id=? ORDER BY a.label`,
      room.id,
    ),
  ]);
  return {
    classroom: { ...room, orgId: undefined },
    madeUp: !realStudents(ctx, room.dataMode),
    students: students.map((row) => ({
      ...row,
      canReset: Boolean(row.canReset),
      mustChange: Boolean(row.mustChange),
      groups: members.filter((m) => m.learnerId === row.id).map((m) => m.groupId),
    })),
    groups,
    requests: requests.map((row) => ({ ...row, hasAccount: Boolean(row.hasAccount) })),
    joinCode: code ?? null,
    coTeachers: team,
  };
}

/** POST teach/students {classroomId, names:[...]} or, in a made-up class, {count}. Cards are shown once. */
export async function addStudents(ctx) {
  const { db, env, now, body } = ctx;
  const room = await requireClass(ctx, body.classroomId);
  const existing = await all(
    db,
    "SELECT l.alias FROM connect_membership m JOIN connect_learner l ON l.id=m.learner_id WHERE m.classroom_id=?",
    room.id,
  );
  const taken = new Set(existing.map((row) => row.alias.toLowerCase()));
  let names;
  if (realStudents(ctx, room.dataMode)) {
    if (!Array.isArray(body.names) || !body.names.length) return error("invalid-alias");
    names = body.names.map((name) => cleanLine(name, 40));
    const bad = names.find((name) => !validAlias(name));
    if (bad !== undefined) return error("invalid-alias");
    const lower = names.map((name) => name.toLowerCase());
    if (new Set(lower).size !== lower.length || lower.some((name) => taken.has(name)))
      return error("duplicate-name", 409);
  } else {
    if (body.names) return error("made-up-only", 403);
    if (!Number.isInteger(body.count) || body.count < 1 || body.count > 30)
      return error("invalid-limit");
    names = [];
    for (let n = 0; names.length < body.count; n++)
      if (!taken.has(madeUpName(n).toLowerCase())) names.push(madeUpName(n));
  }
  if (existing.length + names.length > MAX_CLASS) return error("class-full", 409);
  const cards = [];
  const rows = [];
  for (const alias of names) {
    const learnerId = id();
    const { loginId, pin, values } = await newCredential(env, now, learnerId);
    rows.push({ id: learnerId, alias, login: loginId, pin: values[2] });
    cards.push({ learnerId, alias, loginId, pin });
  }
  const list = JSON.stringify(rows);
  const from = "FROM json_each(?) j";
  await db.batch([
    stmt(
      db,
      `INSERT INTO connect_learner(id,alias,home_classroom_id,created_at) SELECT j.value->>'id',j.value->>'alias',?,? ${from}`,
      room.id,
      now,
      list,
    ),
    stmt(
      db,
      `INSERT INTO connect_membership(classroom_id,learner_id,joined_at) SELECT ?,j.value->>'id',? ${from}`,
      room.id,
      now,
      list,
    ),
    stmt(
      db,
      `INSERT INTO connect_credential(learner_id,login_id,pin_hash,must_change,updated_at) SELECT j.value->>'id',j.value->>'login',j.value->>'pin',1,? ${from}`,
      now,
      list,
    ),
    audit(ctx, "students-added", room.id, room.orgId),
  ]);
  return ok({ cards });
}

/** POST teach/reset {classroomId, learnerIds}: new PINs. Old PIN and every open session stop at once. */
export async function resetPins(ctx) {
  const { db, env, now, body } = ctx;
  const room = await requireClass(ctx, body.classroomId);
  const ids = Array.isArray(body.learnerIds) ? body.learnerIds.slice(0, MAX_CLASS) : [];
  if (!ids.length) return error("learner-unavailable", 404);
  // Only the class that made an account may reset it; a second class sees the student's work there, not the key.
  const rows = await all(
    db,
    `SELECT l.id,l.alias,c.login_id AS loginId FROM json_each(?) j JOIN connect_learner l ON l.id=j.value
     JOIN connect_membership m ON m.learner_id=l.id AND m.classroom_id=l.home_classroom_id
     JOIN connect_credential c ON c.learner_id=l.id AND c.status='active' WHERE l.home_classroom_id=?`,
    JSON.stringify(ids),
    room.id,
  );
  if (rows.length !== new Set(ids).size) return error("recovery-unavailable", 403);
  const cards = [];
  const changes = [];
  for (const row of rows) {
    const { pin, values } = await newCredential(env, now, row.id);
    changes.push({ id: row.id, pin: values[2], guard: await guardKey(env, row.loginId) });
    cards.push({ learnerId: row.id, alias: row.alias, loginId: row.loginId, pin });
  }
  const list = JSON.stringify(changes);
  await db.batch([
    stmt(
      db,
      `UPDATE connect_credential SET must_change=1,updated_at=?,pin_hash=(SELECT j.value->>'pin' FROM json_each(?) j WHERE j.value->>'id'=learner_id)
      WHERE learner_id IN (SELECT j.value->>'id' FROM json_each(?) j)`,
      now,
      list,
      list,
    ),
    stmt(
      db,
      "DELETE FROM connect_session WHERE role='student' AND subject_id IN (SELECT j.value->>'id' FROM json_each(?) j)",
      list,
    ),
    stmt(
      db,
      "DELETE FROM connect_pin_guard WHERE login_hash IN (SELECT j.value->>'guard' FROM json_each(?) j)",
      list,
    ),
    audit(ctx, "pins-reset", room.id, room.orgId),
  ]);
  return ok({ cards });
}

export async function changeStudent(ctx) {
  const { db, body, now } = ctx;
  const { classroom: room, learner } = await requireMember(ctx, body.classroomId, body.learnerId);
  const atHome = learner.homeClassroomId === room.id;
  switch (body.action) {
    case "archive":
    case "restore": {
      if (!atHome) return error("recovery-unavailable", 403);
      const archived = body.action === "archive";
      await db.batch([
        stmt(
          db,
          "UPDATE connect_credential SET status=?,updated_at=? WHERE learner_id=?",
          archived ? "archived" : "active",
          now,
          learner.id,
        ),
        ...(archived ? [endSessions(db, learner.id)] : []),
        audit(ctx, `student-${body.action}d`, learner.id, room.orgId),
      ]);
      return ok();
    }
    case "rename": {
      if (!realStudents(ctx, room.dataMode)) return error("made-up-only", 403);
      const alias = cleanLine(body.alias, 40);
      if (!atHome || !validAlias(alias)) return error("invalid-alias");
      await db.batch([
        stmt(db, "UPDATE connect_learner SET alias=? WHERE id=?", alias, learner.id),
        audit(ctx, "student-renamed", learner.id, room.orgId),
      ]);
      return ok();
    }
    case "transfer": {
      if (!atHome || !room.isOwner) return error("recovery-unavailable", 403);
      const to = await requireClass(ctx, body.toClassroomId, { owner: true });
      if (to.id === room.id) return error("invalid-classroom");
      await db.batch([
        stmt(
          db,
          "INSERT OR IGNORE INTO connect_membership(classroom_id,learner_id,joined_at) VALUES (?,?,?)",
          to.id,
          learner.id,
          now,
        ),
        stmt(db, "UPDATE connect_learner SET home_classroom_id=? WHERE id=?", to.id, learner.id),
        ...leave(db, room.id, learner.id),
        audit(ctx, "student-moved", learner.id, room.orgId),
      ]);
      return ok();
    }
    case "remove": {
      // Their own class deletes the account; any other class only takes them off its list.
      if (atHome && !room.isOwner) return error("recovery-unavailable", 403);
      if (atHome) await deleteLearners(db, [learner.id]);
      else await db.batch(leave(db, room.id, learner.id));
      await audit(ctx, atHome ? "student-deleted" : "student-left", learner.id, room.orgId).run();
      return ok();
    }
    default:
      return error("unavailable", 404);
  }
}
const leave = (db, classroomId, learnerId) => [
  stmt(
    db,
    "DELETE FROM connect_group_member WHERE learner_id=? AND group_id IN (SELECT id FROM connect_group WHERE classroom_id=?)",
    learnerId,
    classroomId,
  ),
  stmt(
    db,
    "DELETE FROM connect_assignment_recipient WHERE learner_id=? AND assignment_id IN (SELECT id FROM connect_assignment WHERE classroom_id=?)",
    learnerId,
    classroomId,
  ),
  stmt(
    db,
    "DELETE FROM connect_membership WHERE classroom_id=? AND learner_id=?",
    classroomId,
    learnerId,
  ),
];

export async function classCode(ctx) {
  const room = await requireClass(ctx, ctx.body.classroomId);
  if (ctx.body.off === true) {
    await ctx.db.batch([
      stmt(ctx.db, "DELETE FROM connect_class_code WHERE classroom_id=?", room.id),
      audit(ctx, "class-code-off", room.id, room.orgId),
    ]);
    return ok();
  }
  if (!realStudents(ctx, room.dataMode)) return error("made-up-only", 403);
  const seats = ctx.body.seats;
  if (!Number.isInteger(seats) || seats < 1 || seats > MAX_CLASS) return error("invalid-limit");
  const code = await issueClassCode(ctx, room.id, seats);
  await audit(ctx, "class-code-made", room.id, room.orgId).run();
  return ok(code);
}

/** POST teach/requests {classroomId, requestId, accept}. Accepting makes the account; declining deletes the request. */
export async function answerRequest(ctx) {
  const { db, body, now } = ctx;
  const room = await requireClass(ctx, body.classroomId);
  const row = isId(body.requestId)
    ? await get(
        db,
        "SELECT * FROM connect_join_request WHERE id=? AND classroom_id=? AND expires_at>?",
        body.requestId,
        room.id,
        now,
      )
    : null;
  if (!row) return error("request-unavailable", 404);
  const drop = stmt(db, "DELETE FROM connect_join_request WHERE id=?", row.id);
  if (body.accept !== true) {
    await db.batch([drop, audit(ctx, "join-declined", room.id, room.orgId)]);
    return ok();
  }
  const { n } = await get(
    db,
    "SELECT COUNT(*) AS n FROM connect_membership WHERE classroom_id=?",
    room.id,
  );
  if (n >= MAX_CLASS) return error("class-full", 409);
  const learnerId = row.learner_id ?? id();
  const join = stmt(
    db,
    "INSERT OR IGNORE INTO connect_membership(classroom_id,learner_id,joined_at) VALUES (?,?,?)",
    room.id,
    learnerId,
    now,
  );
  await db.batch([
    ...(row.learner_id
      ? [join]
      : [
          stmt(
            db,
            "INSERT INTO connect_learner(id,alias,home_classroom_id,created_at) VALUES (?,?,?,?)",
            learnerId,
            row.alias,
            room.id,
            now,
          ),
          join,
          insertCredential(db, [learnerId, row.login_id, row.pin_hash, 0, now]),
        ]),
    drop,
    audit(ctx, "join-accepted", learnerId, room.orgId),
  ]);
  return ok();
}

export async function saveGroup(ctx) {
  const { db, body, now } = ctx;
  const room = await requireClass(ctx, body.classroomId);
  const known = isId(body.groupId)
    ? await get(
        db,
        "SELECT id FROM connect_group WHERE id=? AND classroom_id=?",
        body.groupId,
        room.id,
      )
    : null;
  if (body.groupId && !known) return error("group-unavailable", 404);
  if (body.remove === true) {
    if (!known) return error("group-unavailable", 404);
    await stmt(db, "DELETE FROM connect_group WHERE id=?", known.id).run();
    return ok();
  }
  const name = cleanLine(body.name, 40);
  const ids = Array.isArray(body.learnerIds)
    ? [...new Set(body.learnerIds)].filter(isId).slice(0, MAX_CLASS)
    : [];
  if (!name || !ids.length) return error("invalid-group");
  const groupId = known?.id ?? id();
  await db.batch([
    stmt(
      db,
      "INSERT INTO connect_group VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name",
      groupId,
      room.id,
      name,
      now,
    ),
    stmt(db, "DELETE FROM connect_group_member WHERE group_id=?", groupId),
    // The SELECT keeps a student of another class out of the group, whatever ids were sent.
    stmt(
      db,
      "INSERT INTO connect_group_member SELECT ?,learner_id FROM connect_membership WHERE classroom_id=? AND learner_id IN (SELECT value FROM json_each(?))",
      groupId,
      room.id,
      JSON.stringify(ids),
    ),
  ]);
  return ok({ groupId });
}

/** Co-teachers are added by the code on their own page, so no list of teachers is ever shown. */
export async function coTeacher(ctx) {
  const { db, body, now } = ctx;
  const room = await requireClass(ctx, body.classroomId, { owner: true });
  if (body.remove) {
    await db.batch([
      stmt(
        db,
        "DELETE FROM connect_co_teacher WHERE classroom_id=? AND teacher_id=?",
        room.id,
        String(body.remove),
      ),
      audit(ctx, "co-teacher-removed", room.id, room.orgId),
    ]);
    return ok();
  }
  const other = await get(
    db,
    "SELECT adult_id AS id FROM connect_teacher_access WHERE share_code=? AND status='approved' AND org_id=? AND adult_id<>?",
    cleanLine(body.shareCode, 20).toUpperCase(),
    room.orgId,
    ctx.session.subjectId,
  );
  if (!other) return error("teacher-unavailable", 404);
  await db.batch([
    stmt(db, "INSERT OR IGNORE INTO connect_co_teacher VALUES (?,?,?)", room.id, other.id, now),
    audit(ctx, "co-teacher-added", room.id, room.orgId),
  ]);
  return ok();
}

export async function exportStudent(ctx) {
  const { url } = ctx;
  const { classroom: room, learner } = await requireMember(
    ctx,
    url.searchParams.get("classroomId"),
    url.searchParams.get("learnerId"),
  );
  if (learner.homeClassroomId !== room.id) deny("recovery-unavailable", 403);
  const record = await exportLearner(ctx.db, learner.id);
  await audit(ctx, "student-exported", learner.id, room.orgId).run();
  return record;
}
