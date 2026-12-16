// The site owner's workspace. Numbers and account references only: it shows no student name and no student work.
import { audit, cleanLine, cleanText, FLAGS, requireOwner } from "./access.js";
import { all, error, get, id, isId, stmt } from "./core.js";
import { deleteLearners, exportLearner, sweep } from "./purge.js";

const ok = (value = {}) => ({ ok: true, ...value });
const DAY = 86_400_000;
// Cloudflare D1 paid-plan prices per million rows written and per GB-month, checked 2026-12-16 against the D1 pricing page.
const PRICE = {
  writesPerMillion: 1,
  storagePerGb: 0.75,
  includedWrites: 50_000_000,
  includedGb: 5,
};

export async function overview(ctx) {
  await requireOwner(ctx);
  const { db, now } = ctx;
  const [totals, teachers, orgs, security, flags, recent] = await Promise.all([
    get(
      db,
      `SELECT (SELECT COUNT(*) FROM connect_adult WHERE role='teacher') AS teacherAccounts,
        (SELECT COUNT(*) FROM connect_adult WHERE role='family') AS familyAccounts,
        (SELECT COUNT(*) FROM connect_learner) AS students,
        (SELECT COUNT(*) FROM connect_credential WHERE last_active_at>?1) AS activeThisWeek,
        (SELECT COUNT(*) FROM connect_classroom WHERE kind='class' AND archived_at IS NULL) AS classes,
        (SELECT COUNT(*) FROM connect_assignment WHERE archived_at IS NULL) AS assignments,
        (SELECT COUNT(*) FROM connect_submission) AS submissions,
        (SELECT COUNT(*) FROM connect_submission WHERE submitted_at>?1) AS submissionsThisWeek,
        (SELECT COUNT(*) FROM connect_work) AS savedItems,
        (SELECT COALESCE(SUM(size),0) FROM connect_work) AS savedBytes,
        (SELECT COUNT(*) FROM connect_work WHERE updated_at>?1) AS savesThisWeek`,
      now - 7 * DAY,
    ),
    all(
      db,
      `SELECT a.adult_id AS id,a.status,a.label,a.org_id AS orgId,a.updated_at AS updatedAt,
         (SELECT COUNT(*) FROM connect_classroom c WHERE c.teacher_id=a.adult_id AND c.kind='class' AND c.archived_at IS NULL) AS classes
       FROM connect_teacher_access a ORDER BY a.status='requested' DESC,a.updated_at DESC LIMIT 300`,
    ),
    all(
      db,
      `SELECT o.id,o.name,o.data_mode AS dataMode,o.authorization_note AS note,o.authorized_at AS authorizedAt,o.retention_days AS retentionDays,
         (SELECT COUNT(*) FROM connect_teacher_access a WHERE a.org_id=o.id AND a.status='approved') AS teachers,
         (SELECT COUNT(*) FROM connect_learner l JOIN connect_classroom c ON c.id=l.home_classroom_id WHERE c.org_id=o.id) AS students
       FROM connect_org o WHERE o.archived_at IS NULL ORDER BY o.name`,
    ),
    get(
      db,
      `SELECT COUNT(*) AS names,COALESCE(SUM(fails),0) AS wrongTries,COALESCE(SUM(locked_until>?1),0) AS locked FROM connect_pin_guard WHERE updated_at>?2`,
      now,
      now - DAY,
    ),
    all(db, "SELECT name,value,updated_at AS updatedAt FROM connect_flag"),
    all(
      db,
      "SELECT at,actor_role AS role,action,org_id AS orgId FROM connect_audit ORDER BY at DESC LIMIT 60",
    ),
  ]);
  const set = new Map(flags.map((row) => [row.name, row]));
  const gb = totals.savedBytes / 1e9;
  // Each save writes the item, its index entry and, often, an evidence row: 4 rows is a cautious average.
  const writes = totals.savesThisWeek * 4 * 4.3;
  return {
    totals,
    teachers,
    orgs,
    security,
    flags: Object.entries(FLAGS).map(([name, value]) => ({
      name,
      on: set.has(name) ? set.get(name).value === "1" : value,
    })),
    realStudents: ctx.features.realStudents,
    family: ctx.features.family,
    lastSweep: set.get("last_sweep")?.updatedAt ?? null,
    cost: {
      monthlyWrites: Math.round(writes),
      storageGb: Number(gb.toFixed(4)),
      aboveIncluded: Number(
        (
          (Math.max(0, writes - PRICE.includedWrites) / 1e6) * PRICE.writesPerMillion +
          Math.max(0, gb - PRICE.includedGb) * PRICE.storagePerGb
        ).toFixed(2),
      ),
    },
    audit: recent,
  };
}

export async function saveOrg(ctx) {
  await requireOwner(ctx);
  const { db, body, now } = ctx;
  const name = cleanLine(body.name, 80);
  const days = body.retentionDays ?? 400;
  if (!name || !Number.isInteger(days) || days < 30 || days > 1100) return error("invalid-org");
  if (body.orgId) {
    const { meta } = await stmt(
      db,
      "UPDATE connect_org SET name=?,retention_days=? WHERE id=?",
      name,
      days,
      body.orgId,
    ).run();
    if (!meta.changes) return error("org-unavailable", 404);
    await audit(ctx, "org-changed", body.orgId, body.orgId).run();
    return ok({ orgId: body.orgId });
  }
  const orgId = id();
  await db.batch([
    stmt(
      db,
      "INSERT INTO connect_org(id,name,retention_days,created_at) VALUES (?,?,?,?)",
      orgId,
      name,
      days,
      now,
    ),
    audit(ctx, "org-created", orgId, orgId),
  ]);
  return ok({ orgId });
}

/** Moving an organization to real students takes the site switch AND a written note of who authorized it. */
export async function authorizeOrg(ctx) {
  await requireOwner(ctx);
  const { db, body, now } = ctx;
  const org = await get(
    db,
    "SELECT id,data_mode AS dataMode FROM connect_org WHERE id=? AND archived_at IS NULL",
    body.orgId ?? "",
  );
  if (!org) return error("org-unavailable", 404);
  const note = cleanText(body.note, 500);
  const on = body.authorized === true;
  if (on && !ctx.features.realStudents) return error("real-students-off", 403);
  if (on && (note.length < 20 || body.confirm !== "school agreement on file"))
    return error("authorization-needed");
  // Made-up classes and real ones never mix: the organization must be empty of students to change either way.
  const { n } = await get(
    db,
    "SELECT COUNT(*) AS n FROM connect_learner l JOIN connect_classroom c ON c.id=l.home_classroom_id WHERE c.org_id=?",
    org.id,
  );
  if (n) return error("org-has-students", 409);
  await db.batch([
    stmt(
      db,
      "UPDATE connect_org SET data_mode=?,authorization_note=?,authorized_at=? WHERE id=?",
      on ? "authorized" : "synthetic",
      on ? note : "",
      on ? now : null,
      org.id,
    ),
    ...(on
      ? [
          stmt(
            db,
            "INSERT INTO connect_consent(id,adult_id,kind,version,granted_at) VALUES (?,?,'school',?,?)",
            id(),
            ctx.session.subjectId,
            org.id,
            now,
          ),
        ]
      : []),
    audit(ctx, on ? "org-authorized" : "org-made-up", org.id, org.id),
  ]);
  return ok();
}

export async function setTeacher(ctx) {
  await requireOwner(ctx);
  const { db, body, now } = ctx;
  const { teacherId, status, orgId } = body;
  if (!isId(teacherId) || !["approved", "suspended"].includes(status))
    return error("teacher-unavailable", 404);
  if (
    status === "approved" &&
    !(await get(db, "SELECT 1 FROM connect_org WHERE id=? AND archived_at IS NULL", orgId ?? ""))
  )
    return error("org-unavailable", 404);
  const current = await get(
    db,
    "SELECT org_id AS orgId FROM connect_teacher_access WHERE adult_id=?",
    teacherId,
  );
  if (!current) return error("teacher-unavailable", 404);
  if (status === "approved" && current.orgId && current.orgId !== orgId) {
    const owns = await get(
      db,
      "SELECT 1 FROM connect_classroom WHERE teacher_id=? AND kind='class'",
      teacherId,
    );
    if (owns) return error("teacher-has-classes", 409);
  }
  await db.batch([
    stmt(
      db,
      "UPDATE connect_teacher_access SET status=?,org_id=COALESCE(?,org_id),updated_at=? WHERE adult_id=?",
      status,
      orgId ?? null,
      now,
      teacherId,
    ),
    ...(status === "suspended"
      ? [stmt(db, "DELETE FROM connect_session WHERE role='teacher' AND subject_id=?", teacherId)]
      : []),
    audit(ctx, `teacher-${status}`, teacherId, orgId ?? current.orgId),
  ]);
  return ok();
}

export async function setFlag(ctx) {
  await requireOwner(ctx);
  if (!Object.hasOwn(FLAGS, ctx.body.name ?? "") || typeof ctx.body.on !== "boolean")
    return error("unavailable", 404);
  await ctx.db.batch([
    stmt(
      ctx.db,
      "INSERT INTO connect_flag VALUES (?,?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",
      ctx.body.name,
      ctx.body.on ? "1" : "0",
      ctx.now,
    ),
    audit(ctx, `flag-${ctx.body.name}-${ctx.body.on ? "on" : "off"}`),
  ]);
  return ok();
}

export async function runSweep(ctx) {
  await requireOwner(ctx);
  const result = await sweep(ctx.db, ctx.now);
  await audit(ctx, "retention-run").run();
  return ok(result);
}

/** A written request from a school or guardian, by login name. Returns or deletes that one record. */
export async function dataRequest(ctx) {
  await requireOwner(ctx);
  const loginId = cleanLine(ctx.body.loginId, 20);
  const [word = "", code = ""] = loginId.split("-");
  const row = await get(
    ctx.db,
    "SELECT learner_id AS id FROM connect_credential WHERE login_id=?",
    `${word.toLowerCase()}-${code.toUpperCase()}`,
  );
  if (!row) return error("learner-unavailable", 404);
  if (ctx.body.action === "export") {
    await audit(ctx, "owner-exported", row.id).run();
    return exportLearner(ctx.db, row.id);
  }
  if (ctx.body.action === "delete" && ctx.body.confirm === loginId) {
    await deleteLearners(ctx.db, [row.id]);
    await audit(ctx, "owner-deleted", row.id).run();
    return ok();
  }
  return error("confirm-needed");
}

export async function auditLog(ctx) {
  await requireOwner(ctx);
  const before = Number(ctx.url.searchParams.get("before")) || ctx.now + 1;
  return {
    audit: await all(
      ctx.db,
      "SELECT at,actor_role AS role,actor_id AS actor,action,target,org_id AS orgId FROM connect_audit WHERE at<? ORDER BY at DESC LIMIT 200",
      before,
    ),
  };
}
